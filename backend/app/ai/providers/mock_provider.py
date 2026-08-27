"""
Mock provider — NOT used unless a developer explicitly sets
LLM_PROVIDER=mock in `.env`. It exists purely so the orchestration
pipeline (agents, WebSocket events, DB writes, report assembly) can be
exercised end-to-end while waiting on a real Gemini/OpenAI/Anthropic key.

It never ships as the default and every response is tagged so it's
obvious in logs/UI that mock data is in play.
"""
import asyncio
import random

from app.ai.llm_client import LLMClient

_TAG = "[MOCK PROVIDER — set LLM_PROVIDER to gemini/openai/anthropic for real output]"


class MockClient(LLMClient):
    provider_name = "mock"

    async def complete_text(self, system: str, user: str, *, temperature: float = 0.7, json_mode: bool = False) -> str:
        await asyncio.sleep(0.4 + random.random() * 0.4)

        # Route on precise, non-overlapping markers. Checking task markers
        # from the user message first avoids false substring matches inside
        # the system prompts (e.g. the Coach prompt mentions "the Evaluator's
        # scores", and the Evaluator prompt mentions "the Coach agent" — both
        # of these previously caused a naive `"evaluator" in system.lower()`
        # style check to misroute).
        user_lower = user.lower()
        system_lower = system.lower()

        if "task: plan" in user_lower:
            return self._plan_json()
        if "task: next_question" in user_lower:
            return self._question_json()
        if "task: follow_up" in user_lower:
            return f'{{"followUp": "{_TAG} Can you go one level deeper and describe a concrete tradeoff you made?"}}'
        if "score this answer now" in user_lower or "evaluator" in system_lower or "evaluator agent" in system_lower:
            return self._evaluation_json()
        if "write the final feedback report now" in user_lower or "coach" in system_lower or "coach agent" in system_lower:
            return self._report_json()
        return f"{_TAG} This is placeholder text."

    @staticmethod
    def _plan_json() -> str:
        return """
        {"slots": [
          {"tag": "Introduction", "type": "behavioral", "difficulty": 1, "draftText": "%s Walk me through your background."},
          {"tag": "Core Skill", "type": "technical", "difficulty": 2, "draftText": "%s Describe a recent project and your role in it."},
          {"tag": "Problem Solving", "type": "technical", "difficulty": 3, "draftText": "%s Walk through how you'd approach an ambiguous problem in this role."},
          {"tag": "Collaboration", "type": "behavioral", "difficulty": 3, "draftText": "%s Tell me about a time you disagreed with a teammate."},
          {"tag": "Depth Check", "type": "technical", "difficulty": 4, "draftText": "%s What's the hardest tradeoff you've had to make technically?"}
        ]}
        """ % (_TAG, _TAG, _TAG, _TAG, _TAG)

    @staticmethod
    def _question_json() -> str:
        return f'{{"text": "{_TAG} Given what you just described, what would you change if the scale grew 10x?"}}'

    @staticmethod
    def _evaluation_json() -> str:
        base = random.randint(55, 88)
        return f"""
        {{
          "technicalAccuracy": {base}, "communication": {base + 2}, "confidence": {base - 3},
          "problemSolving": {base + 1}, "completeness": {base - 5}, "grammar": {min(base + 10, 97)},
          "clarity": {base}, "relevance": {base + 4}, "overall": {base},
          "feedback": "{_TAG} Solid structure, but go deeper on edge cases and quantify impact.",
          "needsFollowup": {"true" if base < 68 else "false"},
          "followupReason": "Answer was light on specifics"
        }}
        """

    @staticmethod
    def _report_json() -> str:
        return f"""
        {{
          "hiringReadiness": 71, "performanceIndex": 74, "confidenceIndex": 68, "communicationIndex": 76,
          "executiveSummary": "{_TAG} The candidate showed solid fundamentals with room to grow on depth.",
          "hiringRecommendation": {{"verdict": "hire", "label": "Hire", "rationale": "{_TAG} Meets the bar with coaching."}},
          "skillRadar": [
            {{"dimension": "Technical", "score": 74, "fullMark": 100}},
            {{"dimension": "Communication", "score": 76, "fullMark": 100}},
            {{"dimension": "Confidence", "score": 68, "fullMark": 100}},
            {{"dimension": "Problem Solving", "score": 71, "fullMark": 100}},
            {{"dimension": "Behavioral", "score": 73, "fullMark": 100}},
            {{"dimension": "System Design", "score": 65, "fullMark": 100}}
          ],
          "confidenceTrend": [{{"question": "Q1", "score": 60}}, {{"question": "Q2", "score": 70}}],
          "communicationTrend": [{{"question": "Q1", "score": 70}}, {{"question": "Q2", "score": 75}}],
          "technicalAnalysis": {{"label": "Technical Analysis", "score": 74, "rating": "Strong", "highlights": ["Clear reasoning"], "gaps": ["Needs more edge-case coverage"]}},
          "behaviorAnalysis": {{"label": "Behavior Analysis", "score": 73, "rating": "Strong", "highlights": ["Used concrete examples"], "gaps": ["STAR structure inconsistent"]}},
          "questionReview": [],
          "coachInsights": [{{"id": "c1", "type": "strength", "title": "Structured thinking", "detail": "{_TAG} Clear framing before diving into detail."}}],
          "roadmap": [{{"id": "r1", "title": "Practice system design", "description": "{_TAG} Daily drills.", "priority": "high", "estimatedTime": "2 weeks", "resources": [{{"label": "System Design Primer", "type": "reading"}}]}}],
          "improvementPriorities": [{{"id": "p1", "area": "Depth", "impact": 8, "effort": 4, "description": "{_TAG} Push one layer deeper on tradeoffs."}}]
        }}
        """
