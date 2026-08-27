from __future__ import annotations

from enum import Enum
from typing import Literal

from pydantic import Field

from app.schemas.base import CamelModel


class InterviewType(str, Enum):
    technical = "technical"
    behavioral = "behavioral"
    system_design = "system-design"
    mixed = "mixed"


class ExperienceLevel(str, Enum):
    entry = "entry"
    mid = "mid"
    senior = "senior"
    staff = "staff"


AIModule = Literal[
    "resume-analysis",
    "skill-mapping",
    "question-planning",
    "reasoning",
    "adaptive-difficulty",
    "behavior-analysis",
    "confidence-estimation",
    "evaluation",
]


class InterviewConfig(CamelModel):
    target_role: str = Field(min_length=2, max_length=80)
    resume_background: str = Field(min_length=1, max_length=2000)
    interview_type: InterviewType
    experience_level: ExperienceLevel


class InterviewerPersona(CamelModel):
    id: str
    name: str
    role: str
    title: str
    avatar: str
    color: str
    bio: str
    voice_pitch: float = 1.0
    voice_rate: float = 1.0


PANEL_PERSONAS: dict[str, InterviewerPersona] = {
    "alex_tech": InterviewerPersona(
        id="alex_tech",
        name="Alex Chen",
        role="Technical Lead",
        title="Principal Systems Architect",
        avatar="AC",
        color="#19B8B5",
        bio="Probes deep system internals, algorithms, scalability, and code quality.",
        voice_pitch=1.0,
        voice_rate=1.0,
    ),
    "sarah_pm": InterviewerPersona(
        id="sarah_pm",
        name="Sarah Jenkins",
        role="Product Manager",
        title="VP of Product Strategy",
        avatar="SJ",
        color="#F59E0B",
        bio="Challenges on customer empathy, business impact, and product tradeoffs.",
        voice_pitch=1.15,
        voice_rate=1.05,
    ),
    "david_hm": InterviewerPersona(
        id="david_hm",
        name="David Vance",
        role="Hiring Manager",
        title="Director of Engineering",
        avatar="DV",
        color="#3B82F6",
        bio="Assesses team collaboration, ownership, culture, and communication clarity.",
        voice_pitch=0.95,
        voice_rate=0.95,
    ),
    "elena_cx": InterviewerPersona(
        id="elena_cx",
        name="Elena Rostova",
        role="Operations & Reliability",
        title="Lead Reliability Architect",
        avatar="ER",
        color="#EC4899",
        bio="Tests edge-case resilience, failure recovery, and real-world operational friction.",
        voice_pitch=1.05,
        voice_rate=1.0,
    ),
}


class InterviewQuestion(CamelModel):
    id: str
    index: int
    text: str
    tag: str
    type: InterviewType
    difficulty: int = Field(ge=1, le=5)
    follow_up: str | None = None
    interviewer_persona: InterviewerPersona | None = None


class AIModuleStatus(CamelModel):
    module: AIModule
    label: str
    active: bool
    progress: float


class SubmitAnswerRequest(CamelModel):
    question_id: str
    question_index: int
    answer: str = Field(min_length=1)
    duration_seconds: int = 0
    is_followup: bool = False


class QAResponse(CamelModel):
    question_id: str
    question_index: int
    answer: str
    timestamp: int
    duration_seconds: int
    confidence_score: float


class SubmitAnswerResponse(CamelModel):
    response: QAResponse
    confidence_score: float
    difficulty_level: int
    needs_followup: bool
    follow_up_question: str | None = None
    evaluation_summary: str
    is_vague: bool = False
    is_contradictory: bool = False
    interviewer_persona: InterviewerPersona | None = None
    challenging_persona: InterviewerPersona | None = None


class SessionStartResponse(CamelModel):
    session_id: str
    config: InterviewConfig
    questions: list[InterviewQuestion]
    panel_members: list[InterviewerPersona] = Field(default_factory=lambda: list(PANEL_PERSONAS.values()))
    ai_modules: list[AIModuleStatus]
    confidence_score: float
    difficulty_level: int
    started_at: int


class NextQuestionResponse(CamelModel):
    question: InterviewQuestion
    difficulty_level: int


class FinishSessionRequest(CamelModel):
    duration_seconds: int = 0
