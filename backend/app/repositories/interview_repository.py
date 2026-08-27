from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.interview import Answer, Evaluation, InterviewSession, Question, Report


class InterviewRepository:
    def __init__(self, db: AsyncSession):
        self.db = db

    # --- Session ---
    async def create_session(
        self, *, target_role: str, resume_background: str, interview_type: str, experience_level: str, difficulty: int
    ) -> InterviewSession:
        session = InterviewSession(
            target_role=target_role,
            resume_background=resume_background,
            interview_type=interview_type,
            experience_level=experience_level,
            difficulty_level=difficulty,
        )
        self.db.add(session)
        await self.db.flush()
        return session

    async def get_session(self, session_id: str) -> InterviewSession | None:
        result = await self.db.execute(
            select(InterviewSession)
            .where(InterviewSession.id == session_id)
            .options(
                selectinload(InterviewSession.questions),
                selectinload(InterviewSession.answers).selectinload(Answer.evaluation),
                selectinload(InterviewSession.report),
            )
        )
        return result.scalar_one_or_none()

    async def update_session(self, session: InterviewSession, **fields) -> None:
        for key, value in fields.items():
            setattr(session, key, value)
        await self.db.flush()

    # --- Questions ---
    async def add_question(
        self, *, session_id: str, idx: int, tag: str, type_: str, difficulty: int, text: str, is_generated: bool,
        persona_id: str = "alex_tech",
    ) -> Question:
        q = Question(
            session_id=session_id, idx=idx, tag=tag, type=type_, difficulty=difficulty,
            text=text, is_generated=is_generated, persona_id=persona_id,
        )
        self.db.add(q)
        await self.db.flush()
        return q

    async def get_question(self, session_id: str, idx: int) -> Question | None:
        result = await self.db.execute(
            select(Question).where(Question.session_id == session_id, Question.idx == idx)
        )
        return result.scalar_one_or_none()

    async def update_question_text(self, question: Question, *, text: str, difficulty: int) -> None:
        question.text = text
        question.difficulty = difficulty
        question.is_generated = True
        await self.db.flush()

    # --- Answers / Evaluations ---
    async def add_answer(
        self, *, session_id: str, question_id: str, question_index: int, text: str,
        duration_seconds: int, is_followup: bool,
    ) -> Answer:
        answer = Answer(
            session_id=session_id, question_id=question_id, question_index=question_index,
            text=text, duration_seconds=duration_seconds, is_followup=is_followup,
        )
        self.db.add(answer)
        await self.db.flush()
        return answer

    async def add_evaluation(self, *, answer_id: str, scores: dict) -> Evaluation:
        ev = Evaluation(
            answer_id=answer_id,
            technical_accuracy=scores["technicalAccuracy"],
            communication=scores["communication"],
            confidence=scores["confidence"],
            problem_solving=scores["problemSolving"],
            completeness=scores["completeness"],
            grammar=scores["grammar"],
            clarity=scores["clarity"],
            relevance=scores["relevance"],
            overall=scores["overall"],
            feedback=scores["feedback"],
            needs_followup=scores["needsFollowup"],
            followup_reason=scores.get("followupReason"),
            persona_id=scores.get("challengingPersona"),
        )
        self.db.add(ev)
        await self.db.flush()
        return ev

    async def get_answers_for_session(self, session_id: str) -> list[Answer]:
        result = await self.db.execute(
            select(Answer)
            .where(Answer.session_id == session_id)
            .options(selectinload(Answer.evaluation))
            .order_by(Answer.created_at)
        )
        return list(result.scalars().all())

    # --- Report ---
    async def save_report(self, *, session_id: str, payload: dict) -> Report:
        report = Report(session_id=session_id, payload=payload)
        self.db.add(report)
        await self.db.flush()
        return report
