"""
Relational schema.

InterviewSession -> Question (1:N, ordered by idx)
InterviewSession -> Answer (1:N)
Answer -> Evaluation (1:1)
InterviewSession -> Report (1:1, JSON snapshot of the final coach report)

Report is stored as a JSON payload rather than fully normalized columns —
its shape (radar charts, roadmaps, nested arrays) is presentation-oriented
and only ever read/written as a whole, so normalizing it would add many
join-only tables for no query benefit. Sessions/Questions/Answers/
Evaluations — the data that's actually queried and aggregated — are fully
relational.
"""
import uuid
from datetime import datetime

from sqlalchemy import JSON, DateTime, Float, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


def _uuid() -> str:
    return str(uuid.uuid4())


class InterviewSession(Base):
    __tablename__ = "interview_sessions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)

    target_role: Mapped[str] = mapped_column(String(120))
    resume_background: Mapped[str] = mapped_column(Text)
    interview_type: Mapped[str] = mapped_column(String(20))  # technical | behavioral | system-design | mixed
    experience_level: Mapped[str] = mapped_column(String(10))  # entry | mid | senior | staff

    status: Mapped[str] = mapped_column(String(20), default="active")  # active | finished
    current_index: Mapped[int] = mapped_column(Integer, default=0)
    confidence_score: Mapped[float] = mapped_column(Float, default=50.0)
    difficulty_level: Mapped[int] = mapped_column(Integer, default=2)
    duration_seconds: Mapped[int] = mapped_column(Integer, default=0)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    questions: Mapped[list["Question"]] = relationship(
        back_populates="session", cascade="all, delete-orphan", order_by="Question.idx"
    )
    answers: Mapped[list["Answer"]] = relationship(back_populates="session", cascade="all, delete-orphan")
    report: Mapped["Report | None"] = relationship(back_populates="session", uselist=False, cascade="all, delete-orphan")


class Question(Base):
    __tablename__ = "questions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    session_id: Mapped[str] = mapped_column(ForeignKey("interview_sessions.id"), index=True)

    idx: Mapped[int] = mapped_column(Integer)
    tag: Mapped[str] = mapped_column(String(60))
    type: Mapped[str] = mapped_column(String(20))
    difficulty: Mapped[int] = mapped_column(Integer)
    text: Mapped[str] = mapped_column(Text)
    persona_id: Mapped[str | None] = mapped_column(String(40), nullable=True, default="alex_tech")
    is_generated: Mapped[bool] = mapped_column(default=False)  # False until adaptively (re)generated for real

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    session: Mapped["InterviewSession"] = relationship(back_populates="questions")


class Answer(Base):
    __tablename__ = "answers"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    session_id: Mapped[str] = mapped_column(ForeignKey("interview_sessions.id"), index=True)
    question_id: Mapped[str] = mapped_column(ForeignKey("questions.id"))

    question_index: Mapped[int] = mapped_column(Integer)
    text: Mapped[str] = mapped_column(Text)
    duration_seconds: Mapped[int] = mapped_column(Integer, default=0)
    is_followup: Mapped[bool] = mapped_column(default=False)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    session: Mapped["InterviewSession"] = relationship(back_populates="answers")
    evaluation: Mapped["Evaluation | None"] = relationship(
        back_populates="answer", uselist=False, cascade="all, delete-orphan"
    )


class Evaluation(Base):
    __tablename__ = "evaluations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    answer_id: Mapped[str] = mapped_column(ForeignKey("answers.id"), unique=True)

    technical_accuracy: Mapped[float] = mapped_column(Float)
    communication: Mapped[float] = mapped_column(Float)
    confidence: Mapped[float] = mapped_column(Float)
    problem_solving: Mapped[float] = mapped_column(Float)
    completeness: Mapped[float] = mapped_column(Float)
    grammar: Mapped[float] = mapped_column(Float)
    clarity: Mapped[float] = mapped_column(Float)
    relevance: Mapped[float] = mapped_column(Float)
    overall: Mapped[float] = mapped_column(Float)

    feedback: Mapped[str] = mapped_column(Text)
    needs_followup: Mapped[bool] = mapped_column(default=False)
    followup_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    persona_id: Mapped[str | None] = mapped_column(String(40), nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    answer: Mapped["Answer"] = relationship(back_populates="evaluation")


class Report(Base):
    __tablename__ = "reports"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    session_id: Mapped[str] = mapped_column(ForeignKey("interview_sessions.id"), unique=True)

    payload: Mapped[dict] = mapped_column(JSON)

    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    session: Mapped["InterviewSession"] = relationship(back_populates="report")
