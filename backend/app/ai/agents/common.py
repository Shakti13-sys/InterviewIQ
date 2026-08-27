"""Shared data shapes and formatting helpers used by all three agents."""
from dataclasses import dataclass


@dataclass
class TranscriptTurn:
    question_index: int
    tag: str
    type: str
    difficulty: int
    question_text: str
    answer_text: str | None
    is_followup: bool
    evaluation: dict | None  # evaluator output for this turn, if scored yet


def format_transcript(turns: list[TranscriptTurn]) -> str:
    if not turns:
        return "(no questions asked yet — this is the first question)"

    lines = []
    for t in turns:
        kind = "FOLLOW-UP" if t.is_followup else "QUESTION"
        lines.append(f"[{kind} Q{t.question_index + 1} | tag={t.tag} | type={t.type} | difficulty={t.difficulty}]")
        lines.append(f"Asked: {t.question_text}")
        if t.answer_text is not None:
            lines.append(f"Candidate answered: {t.answer_text}")
            if t.evaluation:
                ev = t.evaluation
                lines.append(
                    f"Evaluator scores: overall={ev.get('overall')} technicalAccuracy={ev.get('technicalAccuracy')} "
                    f"communication={ev.get('communication')} completeness={ev.get('completeness')} "
                    f"relevance={ev.get('relevance')} confidence={ev.get('confidence')}"
                )
        else:
            lines.append("Candidate has not answered yet.")
        lines.append("")
    return "\n".join(lines)


def format_config(target_role: str, experience_level: str, interview_type: str, resume_background: str) -> str:
    return (
        f"Target role: {target_role}\n"
        f"Experience level: {experience_level}\n"
        f"Interview type/focus: {interview_type}\n"
        f"Candidate background: {resume_background or '(none provided)'}"
    )
