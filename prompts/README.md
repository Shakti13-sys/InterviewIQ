# Prompts

The three agent prompts that power InterviewIQ's multi-agent interview
engine: **Interviewer**, **Evaluator**, and **Coach**. This is both the
documentation for the prompt engineering behind this project *and* the
live source the backend loads at runtime — see "Relationship to the
backend" below.

## Files

| File | Agent | Purpose |
|---|---|---|
| `interviewer.md` | Interviewer | Conducts the live interview — asks one question at a time, adapts difficulty to how the candidate is doing, generates role-specific questions across multi-persona panel roles (Alex Chen, Sarah Jenkins, David Vance, Elena Rostova), and asks targeted follow-ups. Never scores, never reveals internal reasoning, never gives hints. |
| `evaluator.md` | Evaluator | Scores each answer on confidence, technical correctness, communication, and customer empathy; detects hesitation, vagueness (`isVague`), and contradictions (`isContradictory`); gives concise structured feedback; triggers cross-examinations. |
| `coach.md` | Coach | Synthesizes the full scored transcript into the final report: executive summary, hiring recommendation, panel debriefs for all 4 interviewers, skill radar, question-by-question review, impact-vs-effort priorities, and a practice roadmap. |

Each prompt is intentionally **generic and role-agnostic** — no hardcoded
company names, no hardcoded questions, no assumptions about a specific
product or team. The same three prompts work for an entry-level
frontend interview, a senior backend system-design interview, or an AI/ML
role, purely based on the role/experience-level/interview-type context
supplied at runtime.

## How these prompts are intended to be used

Each file is a **system prompt**: the persona, rules, and output contract
for one agent, meant to be paired with a per-call **user message** that
supplies the actual runtime context (target role, experience level,
interview type, candidate background, the running transcript, and — for
the Evaluator and Coach — the specific answer or full session being
assessed). The system prompt stays fixed across a session; the user message
changes every call.

A typical call therefore looks like:

```
system:  <the full contents of interviewer.md>
user:    "Target role: Backend Engineer (Senior). Interview type: technical.
          Transcript so far: ... Generate the next question."
```

## Relationship to the backend

This folder is both the **documentation** for the three prompts and their
**single runtime source** — the backend loads them directly from here at
startup (`backend/app/ai/prompt_loader.py` resolves the project root and
reads `prompts/{name}.md`; each agent in `backend/app/ai/agents/` calls
`load_prompt("interviewer.md")` etc.). There is no separate copy
under `backend/app/` — editing a file here changes what the running agents
actually use, immediately (subject to process restart, since prompts are
cached in memory after first load).
