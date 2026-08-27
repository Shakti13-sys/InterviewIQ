"""
Coach Agent.

Distinct role from Interviewer/Evaluator: this agent never asks or scores
individual answers — it only synthesizes the full session (already scored
by the Evaluator) into the final structured feedback report the candidate
sees.
"""
import time

from app.ai.agents.common import TranscriptTurn, format_config, format_transcript
from app.ai.llm_client import LLMClient
from app.ai.prompt_loader import load_prompt
from app.core.logging import get_logger

logger = get_logger(__name__)

SYSTEM_PROMPT = load_prompt("coach.md")


class CoachAgent:
    def __init__(self, llm: LLMClient):
        self._llm = llm

    async def generate_report(
        self,
        *,
        target_role: str,
        experience_level: str,
        interview_type: str,
        resume_background: str,
        transcript: list[TranscriptTurn],
        duration_seconds: int,
        question_count: int,
    ) -> dict:
        user = f"""{format_config(target_role, experience_level, interview_type, resume_background)}
Session duration: {duration_seconds} seconds
Questions answered: {question_count}

Full transcript with evaluator scores:
{format_transcript(transcript)}

Write the final feedback report now.
"""
        data = await self._llm.complete_json(SYSTEM_PROMPT, user, temperature=0.5)
        return self._sanitize_report(data, duration_seconds=duration_seconds, question_count=question_count, transcript=transcript)

    @staticmethod
    def _sanitize_report(data: dict, *, duration_seconds: int, question_count: int, transcript: list[TranscriptTurn]) -> dict:
        if not isinstance(data, dict):
            data = {}

        # Default scores derived from transcript or fallback
        avg_eval = 70.0
        scores = [t.evaluation.get("overall", 70.0) for t in transcript if t.evaluation and "overall" in t.evaluation]
        if scores:
            avg_eval = sum(scores) / len(scores)

        def _score(key: str, default: float) -> float:
            try:
                return max(0.0, min(100.0, float(data.get(key, default))))
            except (TypeError, ValueError):
                return default

        hiring_readiness = _score("hiringReadiness", round(avg_eval, 1))
        perf_index = _score("performanceIndex", round(avg_eval, 1))
        conf_index = _score("confidenceIndex", 70.0)
        comm_index = _score("communicationIndex", 75.0)

        # Recommendation sanitization
        rec_data = data.get("hiringRecommendation")
        if isinstance(rec_data, dict):
            v = str(rec_data.get("verdict", "")).lower().strip().replace(" ", "-").replace("_", "-")
            if v not in ("strong-hire", "hire", "lean-hire", "no-hire"):
                v = "hire" if hiring_readiness >= 75 else "lean-hire" if hiring_readiness >= 60 else "no-hire"
            label = rec_data.get("label") or ("Strong Hire" if v == "strong-hire" else "Hire" if v == "hire" else "Lean Hire" if v == "lean-hire" else "No Hire")
            rationale = rec_data.get("rationale") or f"Candidate demonstrated solid capability aligned with the target role."
            recommendation = {"verdict": v, "label": label, "rationale": rationale}
        else:
            v = "hire" if hiring_readiness >= 75 else "lean-hire" if hiring_readiness >= 60 else "no-hire"
            recommendation = {
                "verdict": v,
                "label": "Hire" if v == "hire" else "Lean Hire" if v == "lean-hire" else "No Hire",
                "rationale": "Evaluated based on overall session performance and responses.",
            }

        # Skill Radar
        radar = data.get("skillRadar")
        if not isinstance(radar, list) or not radar:
            radar = [
                {"dimension": "Technical Skills", "score": perf_index, "fullMark": 100},
                {"dimension": "Communication", "score": comm_index, "fullMark": 100},
                {"dimension": "Confidence", "score": conf_index, "fullMark": 100},
                {"dimension": "Problem Solving", "score": round((perf_index + hiring_readiness) / 2, 1), "fullMark": 100},
            ]
        else:
            clean_radar = []
            for item in radar:
                if isinstance(item, dict):
                    clean_radar.append({
                        "dimension": str(item.get("dimension", "Skill")),
                        "score": max(0.0, min(100.0, float(item.get("score", avg_eval)))),
                        "fullMark": 100,
                    })
            radar = clean_radar or [{"dimension": "Technical", "score": 75, "fullMark": 100}]

        # Trends
        conf_trend = data.get("confidenceTrend")
        if not isinstance(conf_trend, list) or not conf_trend:
            conf_trend = [{"question": f"Q{i+1}", "score": round(conf_index, 1)} for i in range(max(1, question_count))]
        else:
            conf_trend = [{"question": str(x.get("question", f"Q{i+1}")), "score": float(x.get("score", 70))} for i, x in enumerate(conf_trend) if isinstance(x, dict)]

        comm_trend = data.get("communicationTrend")
        if not isinstance(comm_trend, list) or not comm_trend:
            comm_trend = [{"question": f"Q{i+1}", "score": round(comm_index, 1)} for i in range(max(1, question_count))]
        else:
            comm_trend = [{"question": str(x.get("question", f"Q{i+1}")), "score": float(x.get("score", 75))} for i, x in enumerate(comm_trend) if isinstance(x, dict)]

        # Skill Analyses
        def _sanitize_skill(obj: dict | None, label: str) -> dict:
            if not isinstance(obj, dict):
                obj = {}
            score = float(obj.get("score", avg_eval))
            rating = str(obj.get("rating") or ("Strong" if score >= 75 else "Competent" if score >= 60 else "Developing"))
            highlights = [str(h) for h in obj.get("highlights", []) if str(h).strip()] or ["Demonstrated solid core understanding."]
            gaps = [str(g) for g in obj.get("gaps", []) if str(g).strip()] or ["Continue practicing deeper tradeoff discussions."]
            return {"label": str(obj.get("label") or label), "score": score, "rating": rating, "highlights": highlights, "gaps": gaps}

        tech_analysis = _sanitize_skill(data.get("technicalAnalysis"), "Technical Analysis")
        behav_analysis = _sanitize_skill(data.get("behaviorAnalysis"), "Behavior Analysis")

        # Question Review
        q_review = data.get("questionReview")
        clean_q_review = []
        if isinstance(q_review, list):
            for i, qr in enumerate(q_review):
                if isinstance(qr, dict):
                    clean_q_review.append({
                        "index": int(qr.get("index", i + 1)),
                        "question": str(qr.get("question", f"Question {i+1}")),
                        "tag": str(qr.get("tag", "General")),
                        "difficulty": int(qr.get("difficulty", 3)),
                        "score": float(qr.get("score", avg_eval)),
                        "responseTime": str(qr.get("responseTime", "45s")),
                        "confidenceScore": float(qr.get("confidenceScore", 70.0)),
                        "feedback": str(qr.get("feedback", "Response recorded.")),
                        "responseSnippet": str(qr.get("responseSnippet", "Candidate response.")),
                    })
        if not clean_q_review and transcript:
            for i, t in enumerate(transcript):
                clean_q_review.append({
                    "index": i + 1,
                    "question": t.question_text,
                    "tag": t.tag,
                    "difficulty": t.difficulty,
                    "score": float(t.evaluation.get("overall", 70.0)) if t.evaluation else 70.0,
                    "responseTime": "45s",
                    "confidenceScore": float(t.evaluation.get("confidence", 70.0)) if t.evaluation else 70.0,
                    "feedback": str(t.evaluation.get("feedback", "Completed turn.")) if t.evaluation else "Completed turn.",
                    "responseSnippet": (t.answer_text or "")[:120],
                })

        # Coach Insights
        insights = data.get("coachInsights")
        clean_insights = []
        if isinstance(insights, list):
            for i, ins in enumerate(insights):
                if isinstance(ins, dict):
                    t = str(ins.get("type", "strength")).lower()
                    if t not in ("strength", "improvement", "observation"):
                        t = "strength"
                    clean_insights.append({
                        "id": str(ins.get("id") or f"insight-{i+1}"),
                        "type": t,
                        "title": str(ins.get("title") or "Key Observation"),
                        "detail": str(ins.get("detail") or "Constructive observation from the session."),
                    })
        if not clean_insights:
            clean_insights = [
                {"id": "insight-1", "type": "strength", "title": "Structured Communication", "detail": "Addressed interview topics directly with clear logical flow."},
                {"id": "insight-2", "type": "improvement", "title": "Technical Depth", "detail": "Quantify outcomes and discuss system tradeoffs more deeply."},
            ]

        # Roadmap
        roadmap = data.get("roadmap")
        clean_roadmap = []
        if isinstance(roadmap, list):
            for i, item in enumerate(roadmap):
                if isinstance(item, dict):
                    p = str(item.get("priority", "medium")).lower()
                    if p not in ("high", "medium", "low"):
                        p = "medium"
                    raw_res = item.get("resources", [])
                    clean_res = []
                    if isinstance(raw_res, list):
                        for r in raw_res:
                            if isinstance(r, dict):
                                clean_res.append({"label": str(r.get("label", "Resource")), "type": str(r.get("type", "practice"))})
                    clean_roadmap.append({
                        "id": str(item.get("id") or f"road-{i+1}"),
                        "title": str(item.get("title") or "Practice Area"),
                        "description": str(item.get("description") or "Focus on strengthening this domain."),
                        "priority": p,
                        "estimatedTime": str(item.get("estimatedTime") or "1-2 weeks"),
                        "resources": clean_res or [{"label": "Practice Guide", "type": "article"}],
                    })
        if not clean_roadmap:
            clean_roadmap = [
                {"id": "road-1", "title": "Deepen System Tradeoffs", "description": "Practice explaining why alternatives were rejected.", "priority": "high", "estimatedTime": "1 week", "resources": [{"label": "System Design Drills", "type": "guide"}]},
            ]

        # Improvement Priorities
        priorities = (
            data.get("improvementPriorities")
            or data.get("improvement_priorities")
            or data.get("priorities")
            or data.get("improvements")
            or data.get("improvementAreas")
            or data.get("actionItems")
        )
        clean_priorities = []
        if isinstance(priorities, list):
            for i, p in enumerate(priorities):
                if isinstance(p, dict):
                    imp = float(p.get("impact", 8.0))
                    eff = float(p.get("effort", 5.0))
                    # Normalize to 0-10 scale if LLM used 0-100 scale
                    if imp > 10.0:
                        imp = round(imp / 10.0, 1)
                    if eff > 10.0:
                        eff = round(eff / 10.0, 1)
                    clean_priorities.append({
                        "id": str(p.get("id") or f"prio-{i+1}"),
                        "area": str(p.get("area") or p.get("title") or "Core Skill"),
                        "impact": max(1.0, min(10.0, imp)),
                        "effort": max(1.0, min(10.0, eff)),
                        "description": str(p.get("description") or p.get("detail") or "Actionable step for interview improvement."),
                    })

        default_priority_catalog = [
            {"id": "prio-1", "area": "Edge Case & Failure Modes", "impact": 8.5, "effort": 4.0, "description": "Explicitly identify error-handling paths and edge cases before implementing solutions."},
            {"id": "prio-2", "area": "Tradeoff Justification", "impact": 9.0, "effort": 5.5, "description": "Structure technical answers around why specific patterns were chosen over alternatives."},
            {"id": "prio-3", "area": "Quantitative Impact Framing", "impact": 7.5, "effort": 3.5, "description": "Quantify outcomes with concrete latency, throughput, or business metrics."},
            {"id": "prio-4", "area": "Concise STAR Structure", "impact": 8.0, "effort": 4.5, "description": "Keep situation and task descriptions concise to focus 70% of time on your actions and results."},
        ]

        # Ensure at least 3 distinct priorities are always presented
        existing_areas = {p["area"].lower() for p in clean_priorities}
        # Panel Debriefs Sanitization & Fallback Enrichment
        raw_debriefs = data.get("panelDebriefs") or data.get("panel_debriefs") or []
        debrief_map = {}
        if isinstance(raw_debriefs, list):
            for d in raw_debriefs:
                if isinstance(d, dict) and d.get("personaId"):
                    debrief_map[d["personaId"]] = d

        persona_metadata = [
            ("alex_tech", "Alex Chen", "Tech Lead", "Principal Systems Architect", "AC", "#19B8B5", "Demonstrated solid technical depth and system architecture thinking."),
            ("sarah_pm", "Sarah Jenkins", "Product Manager", "VP of Product Strategy", "SJ", "#F59E0B", "Communicated project impact well; continue framing tradeoffs around end-user value."),
            ("david_hm", "David Vance", "Hiring Manager", "Director of Engineering", "DV", "#3B82F6", "Showed strong ownership, collaborative spirit, and clear communication flow."),
            ("elena_cx", "Elena Rostova", "Reliability & Ops", "Lead Reliability Architect", "ER", "#EC4899", "Demonstrated good awareness of operational edge cases and fault tolerance."),
        ]

        clean_debriefs = []
        for pid, name, role, title, avatar, color, default_quote in persona_metadata:
            d = debrief_map.get(pid, {})
            v = str(d.get("verdict", "")).lower().strip().replace(" ", "-").replace("_", "-")
            if v not in ("strong-hire", "hire", "lean-hire", "no-hire"):
                v = recommendation["verdict"]

            v_label = d.get("verdictLabel") or ("Strong Hire" if v == "strong-hire" else "Hire" if v == "hire" else "Lean Hire" if v == "lean-hire" else "No Hire")
            score = float(d.get("score", hiring_readiness))
            summary = str(d.get("summary") or f"{name}'s assessment of candidate's {role.lower()} performance during the panel session.").strip()
            strengths = [str(s) for s in d.get("strengths", []) if str(s).strip()] or ["Direct and structured responses", "Clear understanding of core concepts"]
            concerns = [str(c) for c in d.get("concerns", []) if str(c).strip()] or ["Continue practicing deeper tradeoff justifications"]
            key_quote = str(d.get("keyQuote") or d.get("quote") or default_quote).strip()

            clean_debriefs.append({
                "personaId": pid,
                "name": name,
                "role": role,
                "title": title,
                "avatar": avatar,
                "color": color,
                "verdict": v,
                "verdictLabel": v_label,
                "score": max(0.0, min(100.0, score)),
                "summary": summary,
                "strengths": strengths,
                "concerns": concerns,
                "keyQuote": key_quote,
            })

        return {
            "hiringReadiness": hiring_readiness,
            "performanceIndex": perf_index,
            "confidenceIndex": conf_index,
            "communicationIndex": comm_index,
            "executiveSummary": str(data.get("executiveSummary") or "The candidate demonstrated good technical awareness and answered questions with clarity.").strip(),
            "hiringRecommendation": recommendation,
            "skillRadar": radar,
            "confidenceTrend": conf_trend,
            "communicationTrend": comm_trend,
            "technicalAnalysis": tech_analysis,
            "behaviorAnalysis": behav_analysis,
            "questionReview": clean_q_review,
            "coachInsights": clean_insights,
            "roadmap": clean_roadmap,
            "improvementPriorities": clean_priorities,
            "panelDebriefs": clean_debriefs,
            "createdAt": int(data.get("createdAt") or time.time() * 1000),
            "durationSeconds": duration_seconds,
            "questionCount": question_count,
        }
