"""
Evaluator Agent.

Distinct role from Interviewer/Coach: this agent never decides what to ask
— it only scores a single answer, structured, along multiple independent
dimensions, and flags whether a follow-up is warranted.
"""
from app.ai.llm_client import LLMClient
from app.ai.prompt_loader import load_prompt
from app.core.logging import get_logger

logger = get_logger(__name__)

SYSTEM_PROMPT = load_prompt("evaluator.md")

DIMENSIONS = (
    "technicalAccuracy", "communication", "confidence", "problemSolving",
    "completeness", "grammar", "clarity", "relevance", "overall",
)


class EvaluatorAgent:
    def __init__(self, llm: LLMClient):
        self._llm = llm

    async def evaluate(
        self,
        *,
        target_role: str,
        experience_level: str,
        question_text: str,
        question_type: str,
        question_difficulty: int,
        answer_text: str,
    ) -> dict:
        user = f"""Target role: {target_role}
Experience level: {experience_level}
Question type: {question_type}
Question difficulty: {question_difficulty}/5
Question asked: "{question_text}"
Candidate's answer: "{answer_text}"

Score this answer now.
"""
        data = await self._llm.complete_json(SYSTEM_PROMPT, user, temperature=0.3)
        return self._sanitize(data)

    @staticmethod
    def _sanitize(data: dict) -> dict:
        """Clamp scores to [0,100] and guarantee every expected key exists,
        supporting snake_case, camelCase, and alternate key aliases."""
        if not isinstance(data, dict):
            data = {}

        key_aliases = {
            "technicalAccuracy": ["technicalAccuracy", "technical_accuracy", "technicalCorrectness", "technical_correctness", "technical"],
            "communication": ["communication", "communication_skills", "communicationIndex"],
            "confidence": ["confidence", "confidence_score", "confidenceScore"],
            "problemSolving": ["problemSolving", "problem_solving", "problemSolvingScore"],
            "completeness": ["completeness", "completeness_relevance", "relevance_completeness"],
            "grammar": ["grammar", "grammar_structure"],
            "clarity": ["clarity", "clarity_conciseness"],
            "relevance": ["relevance", "relevance_to_question"],
            "overall": ["overall", "overall_score", "score", "total"],
        }

        clean: dict = {}
        for dim, aliases in key_aliases.items():
            val = None
            for alias in aliases:
                if alias in data and data[alias] is not None:
                    try:
                        val = float(data[alias])
                        break
                    except (TypeError, ValueError):
                        continue
            clean[dim] = max(0.0, min(100.0, val if val is not None else 65.0))

        feedback = data.get("feedback") or data.get("evaluation") or data.get("comments") or "Clear answer addressing core requirements."
        clean["feedback"] = str(feedback).strip()
        
        needs_fup = data.get("needsFollowup") or data.get("needs_followup") or data.get("needsFollowUp") or False
        clean["needsFollowup"] = bool(needs_fup)
        
        clean["followupReason"] = data.get("followupReason") or data.get("followup_reason") or data.get("reason")
        
        # Vagueness & Contradiction detection
        clean["isVague"] = bool(data.get("isVague") or data.get("is_vague") or (clean["completeness"] < 50 and clean["confidence"] > 70))
        clean["isContradictory"] = bool(data.get("isContradictory") or data.get("is_contradictory"))
        
        # Challenging Persona selection
        raw_persona = str(data.get("challengingPersona") or data.get("challenging_persona") or data.get("suggestedPersona") or "").lower()
        if "sarah" in raw_persona or "pm" in raw_persona or "prod" in raw_persona:
            persona_id = "sarah_pm"
        elif "alex" in raw_persona or "tech" in raw_persona or "arch" in raw_persona:
            persona_id = "alex_tech"
        elif "david" in raw_persona or "hm" in raw_persona or "lead" in raw_persona or "behav" in raw_persona:
            persona_id = "david_hm"
        elif "elena" in raw_persona or "cx" in raw_persona or "ops" in raw_persona or "rel" in raw_persona:
            persona_id = "elena_cx"
        else:
            # Fallback heuristic: if technical score is high but communication/completeness is lower, trigger PM
            if clean["technicalAccuracy"] >= 75 and clean["completeness"] < 70:
                persona_id = "sarah_pm"
            elif clean["technicalAccuracy"] < 60:
                persona_id = "alex_tech"
            else:
                persona_id = "david_hm"
        clean["challengingPersona"] = persona_id

        return clean
