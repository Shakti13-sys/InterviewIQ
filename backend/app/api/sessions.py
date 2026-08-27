import time

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.ai.llm_client import LLMError
from app.core.config import get_settings
from app.core.logging import get_logger
from app.db.session import get_db
from app.schemas.feedback import FeedbackReport
from app.schemas.interview import (
    PANEL_PERSONAS,
    AIModuleStatus,
    FinishSessionRequest,
    InterviewConfig,
    InterviewQuestion,
    NextQuestionResponse,
    QAResponse,
    SessionStartResponse,
    SubmitAnswerRequest,
    SubmitAnswerResponse,
)
from app.services.orchestrator import InterviewOrchestrator

router = APIRouter(prefix="/api/v1/sessions", tags=["sessions"])
logger = get_logger(__name__)

_AI_MODULE_DEFS = [
    ("resume-analysis", "Resume Analysis"),
    ("skill-mapping", "Skill Mapping"),
    ("question-planning", "Question Planning"),
    ("reasoning", "Reasoning"),
    ("adaptive-difficulty", "Adaptive Difficulty"),
    ("behavior-analysis", "Behavior Analysis"),
    ("confidence-estimation", "Confidence Estimation"),
]


def _initial_modules() -> list[AIModuleStatus]:
    return [AIModuleStatus(module=m, label=lbl, active=False, progress=0) for m, lbl in _AI_MODULE_DEFS]


@router.post("", response_model=SessionStartResponse)
async def start_session(config: InterviewConfig, db: AsyncSession = Depends(get_db)):
    orchestrator = InterviewOrchestrator(db)
    try:
        session, questions = await orchestrator.start_session(
            target_role=config.target_role,
            resume_background=config.resume_background,
            interview_type=config.interview_type.value,
            experience_level=config.experience_level.value,
        )
    except LLMError as exc:
        logger.exception("LLM error while starting session")
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    return SessionStartResponse(
        session_id=session.id,
        config=config,
        questions=[
            InterviewQuestion(
                id=q.id,
                index=q.idx,
                text=q.text,
                tag=q.tag,
                type=q.type,
                difficulty=q.difficulty,
                interviewer_persona=PANEL_PERSONAS.get(q.persona_id, PANEL_PERSONAS["alex_tech"]),
            )
            for q in questions
        ],
        panel_members=list(PANEL_PERSONAS.values()),
        ai_modules=_initial_modules(),
        confidence_score=session.confidence_score,
        difficulty_level=session.difficulty_level,
        started_at=int(time.time() * 1000),
    )


@router.post("/{session_id}/questions/{idx}/generate", response_model=NextQuestionResponse)
async def generate_question(session_id: str, idx: int, db: AsyncSession = Depends(get_db)):
    orchestrator = InterviewOrchestrator(db)
    try:
        question = await orchestrator.get_or_generate_question(session_id, idx)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except LLMError as exc:
        logger.exception("LLM error while generating question")
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    return NextQuestionResponse(
        question=InterviewQuestion(
            id=question.id,
            index=question.idx,
            text=question.text,
            tag=question.tag,
            type=question.type,
            difficulty=question.difficulty,
            interviewer_persona=PANEL_PERSONAS.get(question.persona_id, PANEL_PERSONAS["alex_tech"]),
        ),
        difficulty_level=question.difficulty,
    )


@router.post("/{session_id}/answers", response_model=SubmitAnswerResponse)
async def submit_answer(session_id: str, body: SubmitAnswerRequest, db: AsyncSession = Depends(get_db)):
    orchestrator = InterviewOrchestrator(db)
    try:
        result = await orchestrator.submit_answer(
            session_id,
            question_id=body.question_id,
            question_index=body.question_index,
            answer_text=body.answer,
            duration_seconds=body.duration_seconds,
            is_followup=body.is_followup,
        )
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except LLMError as exc:
        logger.exception("LLM error while evaluating answer")
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    answer = result["answer"]
    challenging_p = PANEL_PERSONAS.get(result.get("challenging_persona_id"), PANEL_PERSONAS["sarah_pm"])
    interviewer_p = PANEL_PERSONAS.get(result.get("interviewer_persona_id"), PANEL_PERSONAS["alex_tech"])

    return SubmitAnswerResponse(
        response=QAResponse(
            question_id=answer.question_id, question_index=answer.question_index, answer=answer.text,
            timestamp=int(answer.created_at.timestamp() * 1000) if answer.created_at else int(time.time() * 1000),
            duration_seconds=answer.duration_seconds, confidence_score=result["confidence_score"],
        ),
        confidence_score=result["confidence_score"],
        difficulty_level=result["difficulty_level"],
        needs_followup=result["needs_followup"],
        follow_up_question=result["follow_up_question"],
        evaluation_summary=result["evaluation_summary"],
        is_vague=result.get("is_vague", False),
        is_contradictory=result.get("is_contradictory", False),
        interviewer_persona=interviewer_p,
        challenging_persona=challenging_p if result["needs_followup"] else None,
    )


@router.post("/{session_id}/finish", response_model=FeedbackReport)
async def finish_session(session_id: str, body: FinishSessionRequest, db: AsyncSession = Depends(get_db)):
    orchestrator = InterviewOrchestrator(db)
    try:
        session = await orchestrator.repo.get_session(session_id)
        if session is None:
            raise HTTPException(status_code=404, detail="Session not found")
        await orchestrator.repo.update_session(session, duration_seconds=body.duration_seconds)
        await db.commit()
        report = await orchestrator.finish_session(session_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except LLMError as exc:
        logger.exception("LLM error while generating report")
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    return FeedbackReport.model_validate(report)
