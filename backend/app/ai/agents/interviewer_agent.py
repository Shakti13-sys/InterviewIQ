"""
Interviewer Agent.

Distinct role from Evaluator/Coach: this agent's only job is deciding what
to ask next — it never scores answers and never writes the final report.
It performs three related tasks (plan / next question / follow-up), all
under one persona, sharing the same system prompt.
"""
from app.ai.agents.common import TranscriptTurn, format_config, format_transcript
from app.ai.llm_client import LLMClient
from app.ai.prompt_loader import load_prompt
from app.core.logging import get_logger

logger = get_logger(__name__)

SYSTEM_PROMPT = load_prompt("interviewer.md")


class InterviewerAgent:
    def __init__(self, llm: LLMClient):
        self._llm = llm

    async def plan_session(
        self,
        *,
        target_role: str,
        experience_level: str,
        interview_type: str,
        resume_background: str,
        total_questions: int,
    ) -> list[dict]:
        """Produces the session skeleton: tags/types/difficulty + a draft
        opening question. Slots 2..N get their real text generated
        adaptively, just before they're presented (see next_question)."""
        user = f"""TASK: PLAN

{format_config(target_role, experience_level, interview_type, resume_background)}
Number of questions in this session: {total_questions}

Design a {total_questions}-question interview plan for this candidate. Pick a
sensible topic/tag progression for the interview type given (for "mixed",
rotate technical/behavioral/system-design across slots). Assign difficulty
1-5 per slot appropriate to the experience level, generally trending upward
but adapting is expected to happen later based on real answers — this is
just the starting skeleton. Write full, real, ready-to-ask question text for
slot 0 only (the interview opens with it immediately); for the remaining
slots write a reasonable draft (it will be regenerated adaptively later).

Respond with ONLY this JSON shape:
{{"slots": [{{"tag": string, "type": "technical"|"behavioral"|"system-design", "difficulty": number, "draftText": string}}, ...]}}
The array must have exactly {total_questions} items.
"""
        data = await self._llm.complete_json(SYSTEM_PROMPT, user, temperature=0.8)
        slots = []
        if isinstance(data, list):
            slots = data
        elif isinstance(data, dict):
            slots = data.get("slots") or data.get("questions") or data.get("plan") or []

        clean_slots = []
        default_persona_sequence = ["alex_tech", "alex_tech", "sarah_pm", "david_hm", "elena_cx"]

        for i, s in enumerate(slots):
            if isinstance(s, dict):
                stype = s.get("type", interview_type if interview_type != "mixed" else "technical")
                if stype not in ("technical", "behavioral", "system-design"):
                    stype = "technical" if "tech" in str(stype).lower() else "behavioral" if "behav" in str(stype).lower() else "system-design"
                diff = s.get("difficulty", 2 + (i // 2))
                try:
                    diff = max(1, min(5, int(diff)))
                except (TypeError, ValueError):
                    diff = 2

                # Assign persona based on slot type or explicit field
                p_id = s.get("personaId") or s.get("persona_id")
                if not p_id:
                    if stype == "system-design" or (stype == "technical" and i % 2 == 0):
                        p_id = "alex_tech"
                    elif stype == "behavioral" and i == 0:
                        p_id = "david_hm"
                    elif i == 2:
                        p_id = "sarah_pm"
                    elif i == 4:
                        p_id = "elena_cx"
                    else:
                        p_id = default_persona_sequence[i % len(default_persona_sequence)]

                clean_slots.append({
                    "tag": str(s.get("tag") or f"Topic {i + 1}"),
                    "type": stype,
                    "difficulty": diff,
                    "draftText": str(s.get("draftText") or s.get("text") or s.get("question") or ""),
                    "personaId": p_id,
                })

        # Backfill if fewer slots returned
        default_topics = [
            ("Core Background & Experience", "behavioral", 1, "david_hm"),
            ("Technical Problem Solving", "technical", 2, "alex_tech"),
            ("Product Usability & System Design", "system-design", 3, "sarah_pm"),
            ("Engineering Tradeoffs & Depth", "technical", 4, "alex_tech"),
            ("Operational Resilience & Failure Modes", "behavioral", 4, "elena_cx"),
        ]
        while len(clean_slots) < total_questions:
            idx = len(clean_slots)
            topic, def_type, def_diff, def_p = default_topics[idx % len(default_topics)]
            clean_slots.append({
                "tag": topic,
                "type": interview_type if interview_type != "mixed" else def_type,
                "difficulty": def_diff,
                "draftText": f"Let's explore your approach to {topic.lower()}.",
                "personaId": def_p,
            })

        return clean_slots[:total_questions]

    async def next_question(
        self,
        *,
        target_role: str,
        experience_level: str,
        interview_type: str,
        resume_background: str,
        transcript: list[TranscriptTurn],
        slot_tag: str,
        slot_type: str,
        target_difficulty: int,
        persona_id: str = "alex_tech",
    ) -> str:
        """Adaptively (re)generates the real question text for the next slot,
        informed by everything answered so far and speaking in the assigned
        panel member's voice."""
        persona_names = {
            "alex_tech": "Alex Chen (Principal Systems Architect & Tech Lead - focus on deep code/architecture)",
            "sarah_pm": "Sarah Jenkins (VP of Product - focus on customer impact, UX, and business tradeoffs)",
            "david_hm": "David Vance (Director of Engineering - focus on leadership, collaboration, and ownership)",
            "elena_cx": "Elena Rostova (Lead Reliability Architect - focus on failure recovery and edge cases)",
        }
        speaking_persona = persona_names.get(persona_id, persona_names["alex_tech"])

        user = f"""TASK: NEXT_QUESTION

{format_config(target_role, experience_level, interview_type, resume_background)}

Active Speaking Interviewer: {speaking_persona}

Transcript so far:
{format_transcript(transcript)}

Now write the next question speaking directly as {speaking_persona}. It must:
- Cover topic/tag "{slot_tag}" (type: {slot_type})
- Target difficulty {target_difficulty}/5, adjusted based on how the candidate
  has performed so far
- NOT repeat or closely resemble any question already asked above
- Reflect your interviewer persona's perspective naturally

Respond with ONLY this JSON shape:
{{"text": string}}
"""
        data = await self._llm.complete_json(SYSTEM_PROMPT, user, temperature=0.85)
        if isinstance(data, dict):
            return str(data.get("text") or data.get("question") or data.get("nextQuestion") or data.get("draftText") or "").strip()
        if isinstance(data, str):
            return data.strip()
        return ""

    async def follow_up(
        self,
        *,
        target_role: str,
        experience_level: str,
        interview_type: str,
        resume_background: str,
        transcript: list[TranscriptTurn],
        last_question: str,
        last_answer: str,
        evaluation: dict,
        persona_id: str = "sarah_pm",
    ) -> str:
        persona_names = {
            "alex_tech": "Alex Chen (Tech Lead - demanding technical depth, code mechanisms, and performance)",
            "sarah_pm": "Sarah Jenkins (VP of Product - challenging business ROI, customer usability, and product tradeoffs)",
            "david_hm": "David Vance (Hiring Manager - probing team conflict, ownership, and communication)",
            "elena_cx": "Elena Rostova (Reliability Architect - probing edge-cases, outages, and failure modes)",
        }
        speaking_persona = persona_names.get(persona_id, persona_names["sarah_pm"])

        user = f"""TASK: FOLLOW_UP / CROSS-EXAMINATION

{format_config(target_role, experience_level, interview_type, resume_background)}

Speaking Panel Member Intervening: {speaking_persona}

Transcript so far:
{format_transcript(transcript)}

The candidate was just asked: "{last_question}"
They answered: "{last_answer}"
Evaluator feedback: {evaluation.get('feedback')}
Identified Gap / Contradiction: {evaluation.get('followupReason')}
Vagueness Flag: {evaluation.get('isVague', False)}
Contradiction Flag: {evaluation.get('isContradictory', False)}

Write ONE sharp, professional follow-up question speaking as {speaking_persona}.
If you are Sarah (PM) and the candidate gave a purely technical answer, challenge them on customer impact and business implications.
If you are Alex (Tech Lead) and the candidate was vague, probe the exact code/system mechanics.
If you are David (HM), probe their reasoning and leadership tradeoffs.
If you are Elena (Reliability), probe what happens when the system fails.

Reference something concrete from their answer. Do not restate the original question.

Respond with ONLY this JSON shape:
{{"followUp": string}}
"""
        data = await self._llm.complete_json(SYSTEM_PROMPT, user, temperature=0.8)
        if isinstance(data, dict):
            return str(data.get("followUp") or data.get("follow_up") or data.get("question") or data.get("text") or "").strip()
        if isinstance(data, str):
            return data.strip()
        return ""
