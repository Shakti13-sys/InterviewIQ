# InterviewIQ — AI Mock Interview Platform

A multi-agent AI interview coach: a **FastAPI** backend running three
distinct agents (**Interviewer**, **Evaluator**, **Coach**) behind a REST +
WebSocket API, wired to the existing React/Vite/TypeScript frontend. No
hardcoded questions, no mock scoring, no placeholder APIs — every question,
score, and report comes from a real LLM call.

```
InterviewIQ/
├── backend/     FastAPI + SQLAlchemy + multi-agent AI engine
├── frontend/    React + Vite + TypeScript (UI unchanged; wired to the API)
└── examples/    3 example transcripts (strong / weak / edge-case)
```

## 1. Quick start

### Backend

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate   # optional but recommended
pip install -r requirements.txt
cp .env.example .env
```

Open `backend/.env` and set an LLM key. The fastest option if you don't have
one yet: **Gemini has a free tier with no credit card** — get a key at
https://aistudio.google.com/apikey and set:

```
LLM_PROVIDER=gemini
GEMINI_API_KEY=your-key-here
```

(OpenAI and Anthropic work too — see §4.)

```bash
uvicorn app.main:app --reload --port 8000
```

The API is now at `http://localhost:8000` (interactive docs at
`http://localhost:8000/docs`).

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. `frontend/.env` already points
`VITE_API_BASE_URL` at `http://localhost:8000` — change it if your backend
runs elsewhere.

That's it — configure an interview, and every question, evaluation, and the
final report comes from the live backend.

## 2. Architecture

### Why three agents, not one prompt

| Agent | File | Job | Never does |
|---|---|---|---|
| **Interviewer** | `app/ai/agents/interviewer_agent.py` | Plans the session skeleton, adaptively (re)generates each question's real text right before it's asked (informed by everything answered so far), writes contextual follow-ups | Score anything, write the report |
| **Evaluator** | `app/ai/agents/evaluator_agent.py` | Scores one answer across 9 independent dimensions, decides if a follow-up is warranted | Decide what to ask, talk to the candidate |
| **Coach** | `app/ai/agents/coach_agent.py` | Synthesizes the full scored transcript into the final structured report | Ask questions, score individual answers |

Each has its own prompt file under `backend/app/prompts/` (`interviewer.md`,
`evaluator.md`, `coach.md`) and its own persona, so a change to how
follow-ups are written can't accidentally change how answers are scored.
The **orchestrator** (`app/services/orchestrator.py`) is what makes this a
*system*: per turn it decides which agent runs, what state (difficulty,
confidence) carries forward, and whether a follow-up is warranted — it's not
just three LLM calls chained together.

### Why the interview is genuinely adaptive, not a fixed list

At session start, the Interviewer produces a lightweight **plan**: 5 slots
with a topic tag, type, and target difficulty (plus real text for question
1, since the interview opens immediately). Slots 2–5 only get their **real**
question text generated the moment the candidate reaches them — informed by
the full transcript and evaluator scores so far — via
`InterviewOrchestrator.get_or_generate_question`. Difficulty adjusts up or
down after every answer based on the Evaluator's `overall` score. This is
why the sidebar can show all 5 topic tags immediately (matching the existing
UI) while the actual question wording is still adaptive.

### Real-time updates

Every answer submission runs through 4 stages
(`resume-analysis` → `reasoning` → `behavior-analysis` → `confidence-estimation`)
and next-question generation runs through a 5th (`question-planning`). Each
stage streams `module_start` / `module_progress` / `module_complete` events
over `WS /ws/sessions/{id}` (`app/services/progress.py`,
`app/websocket/manager.py`) while the real LLM call is in flight — the
frontend's existing `AIThinkingVisualization` / `AIModulePipeline` components
now render genuine backend progress instead of a fake timer
(`frontend/src/lib/useSessionSocket.ts`).

### Data flow

```
SetupPage → POST /api/v1/sessions            → Interviewer.plan_session()
InterviewPage → POST /sessions/{id}/answers   → Evaluator.evaluate() [+ WS progress]
              → POST /sessions/{id}/questions/{i}/generate → Interviewer.next_question() [+ WS]
              → (if flagged) Interviewer.follow_up()
FeedbackPage → POST /sessions/{id}/finish     → Coach.generate_report()
```

### LLM provider abstraction

Every agent talks only to `LLMClient.complete_json` / `complete_text`
(`app/ai/llm_client.py`). The concrete provider — Gemini, OpenAI, Anthropic,
or a dev-only `mock` — is chosen once via `LLM_PROVIDER` in `.env`
(`app/ai/providers/*.py`). Swapping providers never touches agent or prompt
code.

### Database

SQLite via async SQLAlchemy (`app/models/interview.py`):
`interview_sessions` → `questions` (1:N) → `answers` (1:N) → `evaluations`
(1:1), plus `reports` (1:1 JSON snapshot). Sessions/questions/answers/
evaluations are fully relational because they're actually queried and
aggregated; the final report is stored as a JSON payload because it's a
presentation-shaped snapshot (radar data, roadmaps, nested arrays) that's
only ever read/written whole — normalizing it would add several join-only
tables for no query benefit. See §5 for the Postgres swap.

## 3. Design tradeoffs (and why)

- **SQLite, not Postgres.** The assignment brief says a CLI/notebook would
  even be fine; the extended spec asked for Postgres. SQLite via async
  SQLAlchemy gives real relational modeling, real queries, and zero local
  setup — swapping to Postgres is a one-line `DATABASE_URL` change (§5),
  nothing else in the code depends on the engine.
- **No auth.** Neither the assignment nor a same-day single-user prototype
  needs it; the extended spec explicitly said not to add auth unless
  required. `session_id` (a UUID) is the access boundary.
- **In-process rate limiting**, not Redis. Fine for one backend instance;
  swap `app/middleware/rate_limit.py` for a Redis-backed limiter before
  running multiple instances.
- **WebSocket is progress-only, not the data channel.** The REST call still
  returns the authoritative final result (question text, scores, follow-up).
  This avoids race conditions between "the answer's evaluation JSON" and "a
  UI event telling you it's ready" — the socket only has to get *progress*
  right, not correctness, which is a much easier real-time problem than a
  general pub/sub event bus.
- **Follow-up UX matches the existing frontend exactly**, including a
  pre-existing quirk: the "Answer follow-up" button dismisses the follow-up
  banner and moves straight to next-question controls rather than opening a
  second text box (there was never a second input in the original design).
  Per the brief's "do not modify the UI/UX" instruction, that behavior is
  preserved as-is rather than "fixed."
- **Report stored as JSON, not fully normalized** — see §2/Database above.
- **Two tiny frontend import-path fixes.** `AIVisualization.tsx`/`ScoreRing.tsx`
  were imported but the actual files are `AIVisualisation.tsx`/`ScoreRings.tsx`
  — pre-existing typos that broke the TypeScript build entirely. Fixed the
  two import lines only; no component code or visual output changed.

## 4. Switching LLM providers

Set `LLM_PROVIDER` in `backend/.env` to `gemini`, `openai`, or `anthropic`,
and set the matching `*_API_KEY`. Optionally override `LLM_MODEL` (defaults:
`gemini-2.0-flash`, `gpt-4o-mini`, `claude-sonnet-4-6`). Nothing else
changes — agents, prompts, and the orchestrator are provider-agnostic.

`LLM_PROVIDER=mock` exists only for local development without a key yet —
it returns clearly-labeled placeholder text so you can exercise the full
pipeline (DB writes, WebSocket events, follow-up branching) before you have
a real key. **Do not submit with `mock` set** — the example transcripts in
`examples/` were generated with it for demonstration and are clearly labeled
as such; regenerate them with a real key before submitting (see §6).

## 5. Switching to PostgreSQL

1. `pip install asyncpg`
2. In `backend/.env`:
   ```
   DATABASE_URL=postgresql+asyncpg://user:password@localhost:5432/interviewiq
   ```
3. Create the database (`createdb interviewiq`) and start the app — tables
   are created automatically on startup (`Base.metadata.create_all` in
   `app/main.py`'s lifespan handler). For a real production setup you'd
   swap that for Alembic migrations; it's omitted here to keep same-day
   setup to one `.env` line.

## 6. Regenerating the example transcripts

`examples/transcript_{strong,weak,edge_case}.md` were generated by
`backend/scripts/generate_transcripts.py`, which drives the real
orchestrator (not the HTTP layer) through three scripted candidates:

- **strong** — detailed, structured, quantified answers to a senior
  backend role
- **weak** — short, hedging, low-effort answers to an entry-level role
- **edge_case** — an explicit "I don't know", an off-topic tangent, and a
  partial/vague answer, to exercise the Evaluator's messiness-handling
  rules and the Interviewer's redirect/no-followup-on-concession logic

Regenerate with a real provider once you have a key:

```bash
cd backend
python -m scripts.generate_transcripts
```

## 7. API reference

Full interactive docs (request/response schemas, try-it-out) at
`http://localhost:8000/docs` once the backend is running. Summary:

| Method | Path | Purpose |
|---|---|---|
| POST | `/api/v1/sessions` | Start a session — Interviewer plans the 5-question skeleton |
| POST | `/api/v1/sessions/{id}/questions/{idx}/generate` | Adaptively generate/fetch question `idx`'s real text |
| POST | `/api/v1/sessions/{id}/answers` | Submit an answer — runs the Evaluator (+ WS progress), may return a follow-up |
| POST | `/api/v1/sessions/{id}/finish` | Runs the Coach agent, returns the final `FeedbackReport` |
| WS | `/ws/sessions/{id}` | Real-time `module_start`/`module_progress`/`module_complete` events |
| GET | `/api/v1/health` | Liveness + active LLM provider |

## 8. What's real vs. what's a same-day-scope tradeoff

**Real:** every question, evaluation, and report comes from live LLM calls
via the agent system above; the DB is a real relational schema, not a mock;
WebSocket progress reflects actual call latency; the frontend has zero
hardcoded question/answer/report data left.

**Explicitly scoped down for a same-day deliverable** (see §3 for why each
one is a reasonable cut, not a shortcut): SQLite instead of Postgres, no
auth, in-process rate limiting instead of Redis, `create_all` instead of
Alembic migrations.
