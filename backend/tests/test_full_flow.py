import asyncio
import os
import sys
import unittest
from pathlib import Path

# Add backend directory to sys.path
BACKEND_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import get_settings
from app.ai.llm_client import LLMClient, get_llm_client, LLMError
from app.ai.agents.interviewer_agent import InterviewerAgent
from app.ai.agents.evaluator_agent import EvaluatorAgent
from app.ai.agents.coach_agent import CoachAgent
from app.ai.agents.common import TranscriptTurn
from app.schemas.feedback import FeedbackReport
from app.schemas.interview import InterviewConfig, SessionStartResponse
from app.db.base import Base
from app.db.session import engine, AsyncSessionLocal
from app.services.orchestrator import InterviewOrchestrator
from app.main import app
from httpx import ASGITransport, AsyncClient


class TestInterviewIQFullFlow(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)

    async def test_01_settings_resolution(self):
        settings = get_settings()
        self.assertTrue(len(settings.cors_origins_list) >= 2)
        self.assertIn("http://localhost:5173", settings.cors_origins_list)
        self.assertEqual(settings.APP_NAME, "InterviewIQ")

    async def test_02_evaluator_sanitization(self):
        raw_llm_eval = {
            "technical_accuracy": "88",
            "communication": 82.5,
            "confidence": 79,
            "problem_solving": 85,
            "completeness": 90,
            "grammar": 95,
            "clarity": 88,
            "relevance": 92,
            "overall": 86,
            "feedback": "Great explanation of indexing tradeoffs.",
            "needs_followup": True,
            "followup_reason": "Explore distributed indexing",
        }
        sanitized = EvaluatorAgent._sanitize(raw_llm_eval)
        self.assertEqual(sanitized["technicalAccuracy"], 88.0)
        self.assertEqual(sanitized["problemSolving"], 85.0)
        self.assertTrue(sanitized["needsFollowup"])
        self.assertEqual(sanitized["followupReason"], "Explore distributed indexing")

    async def test_03_coach_report_sanitization_and_validation(self):
        raw_llm_report = {
            "hiringReadiness": 82,
            "performanceIndex": 84,
            "confidenceIndex": 80,
            "communicationIndex": 85,
            "executiveSummary": "Candidate showed strong software engineering fundamentals.",
            "hiringRecommendation": {
                "verdict": "hire",
                "label": "Hire",
                "rationale": "Solid architectural depth and clear communication.",
            },
            "skillRadar": [
                {"dimension": "System Design", "score": 85, "fullMark": 100},
                {"dimension": "Coding", "score": 80, "fullMark": 100},
            ],
            "technicalAnalysis": {
                "label": "Technical Analysis",
                "score": 84,
                "rating": "Strong",
                "highlights": ["Strong knowledge of indexing"],
                "gaps": ["Could mention write performance tradeoffs"],
            },
            "behaviorAnalysis": {
                "label": "Behavior Analysis",
                "score": 82,
                "rating": "Strong",
                "highlights": ["Structured STAR approach"],
                "gaps": ["Be more concise on context"],
            },
        }
        mock_transcript = [
            TranscriptTurn(
                question_index=0,
                tag="Architecture",
                type="technical",
                difficulty=3,
                question_text="Explain B-trees vs LSM trees.",
                answer_text="B-trees optimize for reads while LSM trees optimize for writes.",
                is_followup=False,
                evaluation={"overall": 85, "technicalAccuracy": 85, "communication": 80},
            )
        ]
        sanitized = CoachAgent._sanitize_report(
            raw_llm_report, duration_seconds=120, question_count=1, transcript=mock_transcript
        )
        report = FeedbackReport.model_validate(sanitized)
        self.assertEqual(report.hiring_readiness, 82.0)
        self.assertEqual(report.hiring_recommendation.verdict, "hire")
        self.assertEqual(len(report.question_review), 1)
        self.assertEqual(report.duration_seconds, 120)

    async def test_04_orchestrator_lifecycle_with_mock_client(self):
        from app.ai.providers.mock_provider import MockClient
        async with AsyncSessionLocal() as session:
            orchestrator = InterviewOrchestrator(session)
            # Use MockClient to test deterministic end-to-end orchestration pipeline
            orchestrator.interviewer = InterviewerAgent(MockClient())
            orchestrator.evaluator = EvaluatorAgent(MockClient())
            orchestrator.coach = CoachAgent(MockClient())

            sess, questions = await orchestrator.start_session(
                target_role="Staff Backend Engineer",
                resume_background="8 years distributed systems in Go & Python",
                interview_type="mixed",
                experience_level="staff",
            )
            self.assertEqual(len(questions), 5)
            self.assertTrue(questions[0].is_generated)
            self.assertTrue(len(questions[0].text) > 0)

            # Submit answer to question 0
            ans_res = await orchestrator.submit_answer(
                session_id=sess.id,
                question_id=questions[0].id,
                question_index=0,
                answer_text="I led the migration of a monolith into distributed event-driven services.",
                duration_seconds=45,
                is_followup=False,
            )
            self.assertIn("confidence_score", ans_res)
            self.assertIn("difficulty_level", ans_res)

            # Generate question 1 adaptively
            q1 = await orchestrator.get_or_generate_question(sess.id, 1)
            self.assertTrue(q1.is_generated)
            self.assertTrue(len(q1.text) > 0)

            # Finish session and generate report
            report_data = await orchestrator.finish_session(sess.id)
            report = FeedbackReport.model_validate(report_data)
            self.assertGreater(report.hiring_readiness, 0)
            self.assertIn(report.hiring_recommendation.verdict, ["strong-hire", "hire", "lean-hire", "no-hire"])

    async def test_05_api_endpoints_via_asgi_client(self):
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            # Health check
            res = await client.get("/api/v1/health")
            self.assertEqual(res.status_code, 200)
            self.assertEqual(res.json()["status"], "ok")

            # Root endpoint
            res_root = await client.get("/")
            self.assertEqual(res_root.status_code, 200)
            self.assertEqual(res_root.json()["app"], "InterviewIQ")

    async def test_06_complete_api_session_flow_with_mock_provider(self):
        from unittest.mock import patch
        from app.ai.providers.mock_provider import MockClient

        with patch("app.services.orchestrator.get_llm_client", return_value=MockClient()):
            transport = ASGITransport(app=app)
            async with AsyncClient(transport=transport, base_url="http://test") as client:
                # 1. Start session
                start_res = await client.post(
                    "/api/v1/sessions",
                    json={
                        "targetRole": "Senior Backend Engineer",
                        "resumeBackground": "6 years building microservices with FastAPI and PostgreSQL",
                        "interviewType": "technical",
                        "experienceLevel": "senior",
                    },
                )
                self.assertEqual(start_res.status_code, 200)
                data = start_res.json()
                session_id = data["sessionId"]
                questions = data["questions"]
                self.assertEqual(len(questions), 5)
                self.assertIsNotNone(data["confidenceScore"])

                # 2. Submit answer to question 0
                q0 = questions[0]
                ans_res = await client.post(
                    f"/api/v1/sessions/{session_id}/answers",
                    json={
                        "questionId": q0["id"],
                        "questionIndex": 0,
                        "answer": "I design distributed systems using asynchronous message queues for decoupling and eventual consistency.",
                        "durationSeconds": 30,
                        "isFollowup": False,
                    },
                )
                self.assertEqual(ans_res.status_code, 200)
                ans_data = ans_res.json()
                self.assertIn("confidenceScore", ans_data)
                self.assertIn("needsFollowup", ans_data)

                # 3. Generate question 1
                gen_res = await client.post(f"/api/v1/sessions/{session_id}/questions/1/generate")
                self.assertEqual(gen_res.status_code, 200)
                gen_data = gen_res.json()
                self.assertTrue(len(gen_data["question"]["text"]) > 0)

                # 4. Finish session and verify report
                fin_res = await client.post(
                    f"/api/v1/sessions/{session_id}/finish",
                    json={"durationSeconds": 150},
                )
                self.assertEqual(fin_res.status_code, 200)
                report_data = fin_res.json()
                self.assertIn("hiringReadiness", report_data)
                self.assertIn("hiringRecommendation", report_data)
                self.assertIn("skillRadar", report_data)
                self.assertIn("coachInsights", report_data)
                self.assertIn("roadmap", report_data)

    async def test_07_ai_panel_personas_and_cross_examination(self):
        from unittest.mock import patch
        from app.ai.providers.mock_provider import MockClient

        with patch("app.services.orchestrator.get_llm_client", return_value=MockClient()):
            transport = ASGITransport(app=app)
            async with AsyncClient(transport=transport, base_url="http://test") as client:
                # 1. Start session with multi-persona panel
                start_res = await client.post(
                    "/api/v1/sessions",
                    json={
                        "targetRole": "Principal Architect",
                        "resumeBackground": "10 years distributed microservices and database clustering",
                        "interviewType": "mixed",
                        "experienceLevel": "staff",
                    },
                )
                self.assertEqual(start_res.status_code, 200)
                data = start_res.json()
                self.assertIn("panelMembers", data)
                self.assertEqual(len(data["panelMembers"]), 4)
                # Verify personas are present
                persona_ids = {p["id"] for p in data["panelMembers"]}
                self.assertTrue({"alex_tech", "sarah_pm", "david_hm", "elena_cx"}.issubset(persona_ids))

                # Verify first question has interviewer persona
                q0 = data["questions"][0]
                self.assertIn("interviewerPersona", q0)
                self.assertIsNotNone(q0["interviewerPersona"]["name"])

                # 2. Submit technically accurate answer lacking customer perspective
                ans_res = await client.post(
                    f"/api/v1/sessions/{data['sessionId']}/answers",
                    json={
                        "questionId": q0["id"],
                        "questionIndex": 0,
                        "answer": "We implemented consistent hashing over a distributed cluster with replication factor 3 for optimal write performance.",
                        "durationSeconds": 40,
                        "isFollowup": False,
                    },
                )
                self.assertEqual(ans_res.status_code, 200)
                ans_data = ans_res.json()
                self.assertIn("interviewerPersona", ans_data)


if __name__ == "__main__":
    unittest.main()
