"""
Generates the 2-3 example transcripts required by the assignment deliverable
by running the real orchestrator (Interviewer -> Evaluator -> Coach agents)
against three scripted answer-quality profiles: strong, weak, and an edge-case
transcript exercising "I don't know" / off-topic / partial-credit handling.

Usage:
    cd backend
    python -m scripts.generate_transcripts

Uses whatever LLM_PROVIDER is set in .env. Output goes to ../examples/.
"""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.core.config import get_settings  # noqa: E402
from app.core.logging import configure_logging  # noqa: E402
from app.db.base import Base  # noqa: E402
from app.db.session import AsyncSessionLocal, engine  # noqa: E402
from app.models import interview  # noqa: F401,E402
from app.services.orchestrator import InterviewOrchestrator  # noqa: E402

OUT_DIR = Path(__file__).resolve().parent.parent.parent / "examples"

PROFILES = {
    "strong": {
        "config": {
            "target_role": "Senior Backend Engineer",
            "resume_background": "6 years building distributed systems in Go and Python. Led the migration of a "
                                  "monolithic billing service to event-driven microservices at a fintech startup. "
                                  "Comfortable with Kafka, Postgres, and on-call ownership.",
            "interview_type": "technical",
            "experience_level": "senior",
        },
        "answer_style": "strong",
    },
    "weak": {
        "config": {
            "target_role": "Junior Frontend Developer",
            "resume_background": "Bootcamp graduate, 6 months building small React projects. Comfortable with "
                                  "basic components and CSS, still learning state management patterns.",
            "interview_type": "mixed",
            "experience_level": "entry",
        },
        "answer_style": "weak",
    },
    "edge_case": {
        "config": {
            "target_role": "Product Manager",
            "resume_background": "2 years as an associate PM at a B2B SaaS company. Worked mostly on small feature "
                                  "requests, hasn't led a 0-to-1 launch yet.",
            "interview_type": "behavioral",
            "experience_level": "mid",
        },
        "answer_style": "edge_case",
    },
}


def scripted_answer(style: str, question_index: int, question_text: str) -> str:
    if style == "strong":
        return (
            f"For '{question_text[:60]}...' — I'd start by clarifying the scale and consistency "
            "requirements, since that changes the whole design. In a system I built handling ~40K "
            "writes/sec, we used partitioned Kafka topics keyed by account ID to preserve ordering, "
            "with idempotency keys so retries didn't double-apply. The main tradeoff was write "
            "latency vs. durability — we chose acks=all for the ledger topic specifically because "
            "correctness mattered more than the extra ~15ms. I'd also add a dead-letter queue and "
            "alerting on consumer lag so we catch backpressure before it becomes an outage. If scale "
            "grew 10x, I'd shard further by tenant and consider moving the hot path off the shared "
            "cluster entirely."
        )
    if style == "weak":
        return "Umm I think you would just use React state for that, like useState probably. It should work fine I think."
    # edge_case: alternate between an honest "I don't know", an off-topic answer, and a partial answer
    if question_index == 0:
        return "I don't know, I haven't really been in a situation like that before, sorry."
    if question_index == 1:
        return (
            "So actually my favorite part of the job is the team lunches we do on Fridays, we go to this "
            "great taco place near the office and it's a great way to bond with engineering."
        )
    return (
        "I pushed back on a launch date once because I thought QA needed more time. We ended up delaying "
        "by a week. I don't remember the exact metrics impact though."
    )


async def run_profile(name: str, config: dict, answer_style: str) -> str:
    lines = [f"# Example Transcript — {name.replace('_', ' ').title()}\n"]
    lines.append(f"**Target role:** {config['target_role']}  ")
    lines.append(f"**Experience level:** {config['experience_level']}  ")
    lines.append(f"**Interview type:** {config['interview_type']}  ")
    lines.append(f"**Background:** {config['resume_background']}\n")
    lines.append("---\n")

    async with AsyncSessionLocal() as db:
        orch = InterviewOrchestrator(db)
        session, questions = await orch.start_session(
            target_role=config["target_role"],
            resume_background=config["resume_background"],
            interview_type=config["interview_type"],
            experience_level=config["experience_level"],
        )
        session_id = session.id

        for i in range(3):  # 3 questions per example transcript, keeps generation time reasonable
            question = await orch.get_or_generate_question(session_id, i)
            answer = scripted_answer(answer_style, i, question.text)

            lines.append(f"### Q{i + 1} — {question.tag} (difficulty {question.difficulty}/5)")
            lines.append(f"**Interviewer:** {question.text}\n")
            lines.append(f"**Candidate:** {answer}\n")

            result = await orch.submit_answer(
                session_id, question_id=question.id, question_index=i,
                answer_text=answer, duration_seconds=40, is_followup=False,
            )
            lines.append(f"> Evaluator feedback: {result['evaluation_summary']}")
            lines.append(f"> Confidence: {result['confidence_score']:.0f}/100, difficulty next: {result['difficulty_level']}/5")
            if result["follow_up_question"]:
                lines.append(f"\n**Interviewer (follow-up):** {result['follow_up_question']}\n")
            lines.append("")

        report = await orch.finish_session(session_id)
        lines.append("---\n")
        lines.append("## Final Coach Report\n")
        lines.append(f"- **Hiring readiness:** {report.get('hiringReadiness')}/100")
        lines.append(f"- **Recommendation:** {report.get('hiringRecommendation', {}).get('label')} — "
                      f"{report.get('hiringRecommendation', {}).get('rationale')}")
        lines.append(f"- **Executive summary:** {report.get('executiveSummary')}\n")
        insights = report.get("coachInsights", [])
        if insights:
            lines.append("**Coach insights:**")
            for ins in insights:
                lines.append(f"- [{ins.get('type')}] {ins.get('title')}: {ins.get('detail')}")

    return "\n".join(lines)


async def main():
    configure_logging()
    settings = get_settings()
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    print(f"Generating example transcripts using LLM_PROVIDER={settings.LLM_PROVIDER} ...")
    for name, profile in PROFILES.items():
        print(f"  -> {name}")
        content = await run_profile(name, profile["config"], profile["answer_style"])
        out_path = OUT_DIR / f"transcript_{name}.md"
        out_path.write_text(content, encoding="utf-8")
        print(f"     wrote {out_path}")

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
