from __future__ import annotations

from typing import Literal

from app.schemas.base import CamelModel


class HiringRecommendation(CamelModel):
    verdict: Literal["strong-hire", "hire", "lean-hire", "no-hire"]
    label: str
    rationale: str


class RadarPoint(CamelModel):
    dimension: str
    score: float
    full_mark: float = 100


class TrendPoint(CamelModel):
    question: str
    score: float


class SkillAnalysis(CamelModel):
    label: str
    score: float
    rating: str
    highlights: list[str]
    gaps: list[str]


class QuestionReview(CamelModel):
    index: int
    question: str
    tag: str
    difficulty: int
    score: float
    response_time: str
    confidence_score: float
    feedback: str
    response_snippet: str


class CoachInsight(CamelModel):
    id: str
    type: Literal["strength", "improvement", "observation"]
    title: str
    detail: str


class RoadmapResource(CamelModel):
    label: str
    type: str


class RoadmapItem(CamelModel):
    id: str
    title: str
    description: str
    priority: Literal["high", "medium", "low"]
    estimated_time: str
    resources: list[RoadmapResource]


class ImprovementPriority(CamelModel):
    id: str
    area: str
    impact: float
    effort: float
    description: str


class InterviewerDebrief(CamelModel):
    persona_id: str
    name: str
    role: str
    title: str
    avatar: str
    color: str
    verdict: Literal["strong-hire", "hire", "lean-hire", "no-hire"]
    verdict_label: str
    score: float
    summary: str
    strengths: list[str]
    concerns: list[str]
    key_quote: str


class FeedbackReport(CamelModel):
    hiring_readiness: float
    performance_index: float
    confidence_index: float
    communication_index: float
    executive_summary: str
    hiring_recommendation: HiringRecommendation
    skill_radar: list[RadarPoint]
    confidence_trend: list[TrendPoint]
    communication_trend: list[TrendPoint]
    technical_analysis: SkillAnalysis
    behavior_analysis: SkillAnalysis
    question_review: list[QuestionReview]
    coach_insights: list[CoachInsight]
    roadmap: list[RoadmapItem]
    improvement_priorities: list[ImprovementPriority]
    panel_debriefs: list[InterviewerDebrief] = []
    created_at: int
    duration_seconds: int
    question_count: int
