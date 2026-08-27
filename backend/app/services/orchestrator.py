"""
Orchestration logic — the piece that makes this a multi-agent *system*
rather than three isolated LLM calls. It decides, per turn: which agent
runs, in what order, what state (difficulty/confidence) carries forward,
and whether a follow-up is warranted, then persists everything and streams
progress over the session's WebSocket.
"""
import time

from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.agents.coach_agent import CoachAgent
from app.ai.agents.common import TranscriptTurn
from app.ai.agents.evaluator_agent import EvaluatorAgent
from app.ai.agents.interviewer_agent import InterviewerAgent
from app.ai.llm_client import get_llm_client
from app.core.config import get_settings
from app.core.logging import get_logger
from app.models.interview import Answer, InterviewSession, Question
from app.repositories.interview_repository import InterviewRepository
from app.services.progress import run_module_with_progress

logger = get_logger(__name__)


def _build_transcript(session: InterviewSession, answers: list[Answer], questions: list[Question]) -> list[TranscriptTurn]:
    q_by_idx = {q.idx: q for q in questions}
    turns: list[TranscriptTurn] = []
    for ans in answers:
        q = q_by_idx.get(ans.question_index)
        if not q:
            continue
        turns.append(
            TranscriptTurn(
                question_index=ans.question_index,
                tag=q.tag,
                type=q.type,
                difficulty=q.difficulty,
                question_text=q.text,
                answer_text=ans.text,
                is_followup=ans.is_followup,
                evaluation=_evaluation_dict(ans),
            )
        )
    return turns


def _evaluation_dict(answer: Answer) -> dict | None:
    if not answer.evaluation:
        return None
    ev = answer.evaluation
    return {
        "technicalAccuracy": ev.technical_accuracy, "communication": ev.communication,
        "confidence": ev.confidence, "problemSolving": ev.problem_solving,
        "completeness": ev.completeness, "grammar": ev.grammar, "clarity": ev.clarity,
        "relevance": ev.relevance, "overall": ev.overall, "feedback": ev.feedback,
        "needsFollowup": ev.needs_followup, "followupReason": ev.followup_reason,
    }


class InterviewOrchestrator:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.repo = InterviewRepository(db)
        self.settings = get_settings()
        llm = get_llm_client()
        self.interviewer = InterviewerAgent(llm)
        self.evaluator = EvaluatorAgent(llm)
        self.coach = CoachAgent(llm)

    async def start_session(self, *, target_role: str, resume_background: str, interview_type: str, experience_level: str):
        total = self.settings.TOTAL_QUESTIONS
        slots = await self.interviewer.plan_session(
            target_role=target_role, experience_level=experience_level,
            interview_type=interview_type, resume_background=resume_background,
            total_questions=total,
        )
        if not slots:
            raise RuntimeError("Interviewer agent failed to produce a session plan")

        first_difficulty = int(slots[0].get("difficulty", 2))
        session = await self.repo.create_session(
            target_role=target_role, resume_background=resume_background,
            interview_type=interview_type, experience_level=experience_level,
            difficulty=first_difficulty,
        )

        questions: list[Question] = []
        for i, slot in enumerate(slots[:total]):
            draft = str(slot.get("draftText", "")).strip()
            if i == 0 and not draft:
                draft = f"To start off, could you walk me through your background as a {target_role} and a project you're particularly proud of?"
            elif not draft:
                draft = f"Discuss your approach to {slot.get('tag', 'engineering challenges')}."

            q = await self.repo.add_question(
                session_id=session.id, idx=i,
                tag=slot.get("tag", f"Topic {i + 1}"),
                type_=slot.get("type", interview_type if interview_type != "mixed" else "behavioral"),
                difficulty=int(slot.get("difficulty", first_difficulty)),
                text=draft,
                is_generated=(i == 0),  # question 0's text is real/final already
                persona_id=slot.get("personaId", "alex_tech"),
            )
            questions.append(q)

        await self.db.commit()
        return session, questions

    async def get_or_generate_question(self, session_id: str, idx: int) -> Question:
        """Returns the question for slot `idx`, adaptively generating its real
        text the first time it's reached (informed by everything answered so
        far) rather than using the plan's draft text."""
        session = await self.repo.get_session(session_id)
        if session is None:
            raise ValueError("Session not found")
        question = await self.repo.get_question(session_id, idx)
        if question is None:
            raise ValueError(f"No question planned for slot {idx}")

        if question.is_generated:
            return question

        answers = await self.repo.get_answers_for_session(session_id)
        transcript = _build_transcript(session, answers, session.questions)

        async def _generate():
            return await self.interviewer.next_question(
                target_role=session.target_role, experience_level=session.experience_level,
                interview_type=session.interview_type, resume_background=session.resume_background,
                transcript=transcript, slot_tag=question.tag, slot_type=question.type,
                target_difficulty=session.difficulty_level,
                persona_id=question.persona_id or "alex_tech",
            )

        text = await run_module_with_progress(session_id, "question-planning", "Question Planning", _generate)
        await self.repo.update_question_text(question, text=text or question.text, difficulty=session.difficulty_level)
        await self.repo.update_session(session, current_index=idx)
        await self.db.commit()
        return question

    async def submit_answer(self, session_id: str, *, question_id: str, question_index: int, answer_text: str,
                             duration_seconds: int, is_followup: bool):
        session = await self.repo.get_session(session_id)
        if session is None:
            raise ValueError("Session not found")
        question = await self.repo.get_question(session_id, question_index)
        if question is None:
            raise ValueError("Question not found")

        answer = await self.repo.add_answer(
            session_id=session_id, question_id=question_id, question_index=question_index,
            text=answer_text, duration_seconds=duration_seconds, is_followup=is_followup,
        )
        await self.db.commit()

        # --- Stage 1: resume/context grounding (fast, but real: re-fetch full state) ---
        async def _load_context():
            return await self.repo.get_answers_for_session(session_id)

        answers = await run_module_with_progress(session_id, "resume-analysis", "Resume Analysis", _load_context)

        # --- Stage 2: reasoning + evaluation (the real LLM call) ---
        async def _evaluate():
            return await self.evaluator.evaluate(
                target_role=session.target_role, experience_level=session.experience_level,
                question_text=question.text, question_type=question.type,
                question_difficulty=question.difficulty, answer_text=answer_text,
            )

        scores = await run_module_with_progress(session_id, "reasoning", "Reasoning", _evaluate)
        await self.repo.add_evaluation(answer_id=answer.id, scores=scores)
        await self.db.commit()

        # --- Stage 3: behavior analysis (derive confidence/difficulty signal) ---
        async def _behavior():
            new_confidence = (session.confidence_score * 0.5) + (scores["confidence"] * 0.5)
            return max(10.0, min(97.0, new_confidence))

        new_confidence = await run_module_with_progress(session_id, "behavior-analysis", "Behavior Analysis", _behavior)

        # --- Stage 4: confidence-estimation -> adaptive difficulty + follow-up decision ---
        async def _decide():
            overall = scores["overall"]
            difficulty = session.difficulty_level
            if overall >= 80:
                difficulty = min(5, difficulty + 1)
            elif overall < 50:
                difficulty = max(1, difficulty - 1)

            followup_count = sum(1 for a in answers if a.question_index == question_index and a.is_followup)
            can_followup = followup_count < self.settings.MAX_FOLLOWUPS_PER_QUESTION and not is_followup
            wants_followup = scores["needsFollowup"] and scores["overall"] < self.settings.FOLLOWUP_SCORE_THRESHOLD
            return difficulty, bool(can_followup and wants_followup)

        new_difficulty, needs_followup = await run_module_with_progress(
            session_id, "confidence-estimation", "Confidence Estimation", _decide
        )

        await self.repo.update_session(session, confidence_score=new_confidence, difficulty_level=new_difficulty)
        await self.db.commit()

        follow_up_text = None
        challenging_persona = scores.get("challengingPersona", "sarah_pm")
        if needs_followup:
            transcript = _build_transcript(session, [*answers, answer], session.questions)
            follow_up_text = await self.interviewer.follow_up(
                target_role=session.target_role, experience_level=session.experience_level,
                interview_type=session.interview_type, resume_background=session.resume_background,
                transcript=transcript, last_question=question.text, last_answer=answer_text, evaluation=scores,
                persona_id=challenging_persona,
            )

        return {
            "answer": answer,
            "confidence_score": new_confidence,
            "difficulty_level": new_difficulty,
            "needs_followup": bool(follow_up_text),
            "follow_up_question": follow_up_text,
            "evaluation_summary": scores["feedback"],
            "is_vague": scores.get("isVague", False),
            "is_contradictory": scores.get("isContradictory", False),
            "interviewer_persona_id": question.persona_id or "alex_tech",
            "challenging_persona_id": challenging_persona,
        }

    async def finish_session(self, session_id: str, duration_seconds: int | None = None) -> dict:
        session = await self.repo.get_session(session_id)
        if session is None:
            raise ValueError("Session not found")
        if duration_seconds is not None:
            await self.repo.update_session(session, duration_seconds=duration_seconds)
            await self.db.commit()
        answers = await self.repo.get_answers_for_session(session_id)
        transcript = _build_transcript(session, answers, session.questions)

        report_payload = await self.coach.generate_report(
            target_role=session.target_role, experience_level=session.experience_level,
            interview_type=session.interview_type, resume_background=session.resume_background,
            transcript=transcript, duration_seconds=session.duration_seconds or duration_seconds or 0,
            question_count=len(answers),
        )
        await self.repo.save_report(session_id=session_id, payload=report_payload)
        await self.repo.update_session(session, status="finished")
        await self.db.commit()
        return report_payload
