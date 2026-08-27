# Example Transcript — Strong

**Target role:** Senior Backend Engineer  
**Experience level:** senior  
**Interview type:** technical  
**Background:** 6 years building distributed systems in Go and Python. Led the migration of a monolithic billing service to event-driven microservices at a fintech startup. Comfortable with Kafka, Postgres, and on-call ownership.

---

### Q1 — Introduction (difficulty 1/5)
**Interviewer:** [MOCK PROVIDER — set LLM_PROVIDER to gemini/openai/anthropic for real output] Walk me through your background.

**Candidate:** For '[MOCK PROVIDER — set LLM_PROVIDER to gemini/openai/anthropic...' — I'd start by clarifying the scale and consistency requirements, since that changes the whole design. In a system I built handling ~40K writes/sec, we used partitioned Kafka topics keyed by account ID to preserve ordering, with idempotency keys so retries didn't double-apply. The main tradeoff was write latency vs. durability — we chose acks=all for the ledger topic specifically because correctness mattered more than the extra ~15ms. I'd also add a dead-letter queue and alerting on consumer lag so we catch backpressure before it becomes an outage. If scale grew 10x, I'd shard further by tenant and consider moving the hot path off the shared cluster entirely.

> Evaluator feedback: [MOCK PROVIDER — set LLM_PROVIDER to gemini/openai/anthropic for real output] Solid structure, but go deeper on edge cases and quantify impact.
> Confidence: 60/100, difficulty next: 1/5

### Q2 — Core Skill (difficulty 1/5)
**Interviewer:** [MOCK PROVIDER — set LLM_PROVIDER to gemini/openai/anthropic for real output] Given what you just described, what would you change if the scale grew 10x?

**Candidate:** For '[MOCK PROVIDER — set LLM_PROVIDER to gemini/openai/anthropic...' — I'd start by clarifying the scale and consistency requirements, since that changes the whole design. In a system I built handling ~40K writes/sec, we used partitioned Kafka topics keyed by account ID to preserve ordering, with idempotency keys so retries didn't double-apply. The main tradeoff was write latency vs. durability — we chose acks=all for the ledger topic specifically because correctness mattered more than the extra ~15ms. I'd also add a dead-letter queue and alerting on consumer lag so we catch backpressure before it becomes an outage. If scale grew 10x, I'd shard further by tenant and consider moving the hot path off the shared cluster entirely.

> Evaluator feedback: [MOCK PROVIDER — set LLM_PROVIDER to gemini/openai/anthropic for real output] Solid structure, but go deeper on edge cases and quantify impact.
> Confidence: 59/100, difficulty next: 1/5

**Interviewer (follow-up):** [MOCK PROVIDER — set LLM_PROVIDER to gemini/openai/anthropic for real output] Can you go one level deeper and describe a concrete tradeoff you made?


### Q3 — Problem Solving (difficulty 1/5)
**Interviewer:** [MOCK PROVIDER — set LLM_PROVIDER to gemini/openai/anthropic for real output] Given what you just described, what would you change if the scale grew 10x?

**Candidate:** For '[MOCK PROVIDER — set LLM_PROVIDER to gemini/openai/anthropic...' — I'd start by clarifying the scale and consistency requirements, since that changes the whole design. In a system I built handling ~40K writes/sec, we used partitioned Kafka topics keyed by account ID to preserve ordering, with idempotency keys so retries didn't double-apply. The main tradeoff was write latency vs. durability — we chose acks=all for the ledger topic specifically because correctness mattered more than the extra ~15ms. I'd also add a dead-letter queue and alerting on consumer lag so we catch backpressure before it becomes an outage. If scale grew 10x, I'd shard further by tenant and consider moving the hot path off the shared cluster entirely.

> Evaluator feedback: [MOCK PROVIDER — set LLM_PROVIDER to gemini/openai/anthropic for real output] Solid structure, but go deeper on edge cases and quantify impact.
> Confidence: 63/100, difficulty next: 1/5

---

## Final Coach Report

- **Hiring readiness:** 71/100
- **Recommendation:** Hire — [MOCK PROVIDER — set LLM_PROVIDER to gemini/openai/anthropic for real output] Meets the bar with coaching.
- **Executive summary:** [MOCK PROVIDER — set LLM_PROVIDER to gemini/openai/anthropic for real output] The candidate showed solid fundamentals with room to grow on depth.

**Coach insights:**
- [strength] Structured thinking: [MOCK PROVIDER — set LLM_PROVIDER to gemini/openai/anthropic for real output] Clear framing before diving into detail.