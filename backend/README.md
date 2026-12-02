# RiseCrew backend

FastAPI + LangGraph API for **RiseCrew** ("Hire by proof, not by resume").

The four agents share a small generic framework (agent registry, tool registry, `POST /agents/{name}/run`). The hiring flow is one LangGraph graph built on that framework, with human-in-the-loop pauses so the owner approves the plan and the work test before anything goes out.

## Architecture

```mermaid
flowchart TD
  Owner[Owner / Next.js app] -->|REST + SSE| API[FastAPI]
  API --> Graph[LangGraph hiring graph]
  Graph --> Captain[Captain]
  Graph --> Scout[Scout]
  Graph --> Proof[Proof]
  API --> Rise[Rise student endpoints]
  Captain --> LLM[Gemini / Groq / Ollama / offline]
  Scout --> LLM
  Scout --> Crustdata[Crustdata people search]
  Proof --> LLM
  Proof --> Olostep[Olostep search + scrape]
  Rise --> LLM
  Graph -->|interrupt / resume| Owner
  API --> DB[(Supabase Postgres or SQLite)]
  API --> Mail[Resend or in-app preview]
  API --> GitHub[Public GitHub API]
  Graph --> Events[Event bus]
  Events -->|SSE /events/stream| Office[AI Office + workspace]
```

Crew:

| Agent | Role | Tools |
| --- | --- | --- |
| Captain | Manager. Turns a one-line request into a plan. Stops for approval. | LangGraph, Gemini / Groq / Ollama |
| Scout | Recruiter. Checklist, people search, questions, work tests. | Crustdata, Gemini / Groq / Ollama |
| Proof | Verifier. Claim checks and work-test grading. | Olostep, Gemini / Groq / Ollama |
| Rise | Career coach. Resume vs job match and rewrite of confirmed skills only. | Gemini / Groq / Ollama |

## What is live vs demo

Every integration is a real HTTP adapter. If a key is missing, or the vendor call fails, the adapter returns **labelled demo fixtures** (`source: "demo"`). When the call succeeds, `source` is `"live"`.

| Piece | Live when | Demo when |
| --- | --- | --- |
| Captain / Scout / Proof / Rise reasoning | `GEMINI_API_KEY`, `GROQ_API_KEY`, or a running Ollama at `OLLAMA_BASE_URL` works, in `LLM_PROVIDER_ORDER` | No provider, or every provider fails. A deterministic offline planner still returns a valid plan, checklist, questions, grade and match. Set `LLM_PROVIDER_ORDER=ollama` to keep candidate text on this machine. |
| Scout candidate search | `CRUSTDATA_API_KEY` works against `POST https://api.crustdata.com/person/search` | Seeded Surat accountant shortlist, clearly marked demo |
| Proof claim evidence | `OLOSTEP_API_KEY` works against `/v1/searches` and `/v1/scrapes` | Labelled example portfolio pages |
| Persistence | `SUPABASE_URL` + `SUPABASE_SERVICE_KEY` | Local SQLite file (`SQLITE_PATH`) |
| Work-test email | `RESEND_API_KEY` and `RESEND_FROM` | In-app preview. The submit link still works |
| Proof's repo review | Public GitHub API (no token) plus Gemini or Groq | Offline reviewer if the model or the repo read fails |
| Reminder | Always on while the API process is running. 5 hours before the deadline, once | Logged as a preview when Resend is unset |
| Approvals and activity | Always real: LangGraph interrupt + resume, SSE event stream, activity rows in the database | — |

The seeded `acc-surat` opening and its candidates are demo data so the app has something to show before the first live run. A new run from Home creates a **new** job id and goes through the real graph.

## Setup (Windows PowerShell)

Python 3.11 or newer. From the `backend` folder:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
copy .env.example .env
# Optional: paste keys into .env. The API starts fine with empty keys.
python -m uvicorn app.main:app --reload --port 8000
```

Health check: [http://localhost:8000/health](http://localhost:8000/health). Docs: [http://localhost:8000/docs](http://localhost:8000/docs).

In the Next.js app, copy `.env.example` to `.env.local` and set:

```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Restart `npm run dev`. Leave that variable empty to keep using the frontend mock data.

macOS / Linux is the same, with `source .venv/bin/activate` and `cp .env.example .env`.

## Tests

```powershell
.\.venv\Scripts\Activate.ps1
pytest -q
```

Tests run fully offline (no keys). They cover the hiring graph (plan approval, sourcing, verification, work-test approval, reject), the HTTP endpoints, student match/rewrite, and the demo fallbacks.

## Keys and free accounts

None of these are required to start the API. Add them when you want that part to go live. Do not commit `.env`.

| Variable | What it unlocks | Where to get it (free) |
| --- | --- | --- |
| `GEMINI_API_KEY` | Primary LLM (Gemini 2.5 Flash) | [Google AI Studio](https://aistudio.google.com/apikey) |
| `GROQ_API_KEY` | Backup LLM (`openai/gpt-oss-120b`) | [Groq Cloud keys](https://console.groq.com/keys) |
| `CRUSTDATA_API_KEY` | Live people search for Scout | [Crustdata](https://crustdata.com) dashboard. Homingo credit code: `HOMINGOHACK` (check it is still valid, intended until 6 Dec). |
| `OLOSTEP_API_KEY` | Live page search/scrape for Proof | [Olostep](https://www.olostep.com) dashboard, docs at [docs.olostep.com](https://docs.olostep.com). Homingo credit code: `HMNG5KL`. |
| `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` | Postgres persistence | Free project at [supabase.com](https://supabase.com). Run `supabase/schema.sql` in the SQL editor. Use the service role key only on the server. |
| `FRONTEND_ORIGIN` | CORS allow list | `http://localhost:3000` locally. Add your Vercel URL in production, comma-separated. |
| `APP_BASE_URL` | Origin written into submit and reminder links | `http://localhost:3000` locally. |
| `RESEND_API_KEY` | Send work-test, reminder, round and offer email | [Resend](https://resend.com) free tier. Empty keeps an in-app preview. |
| `RESEND_FROM` | From address Resend will accept | Their free onboarding sender is the usual local value. |

Leave `SUPABASE_*` empty to keep using SQLite. That is enough for the demo and for local judging.

## Main endpoints

These match `src/lib/api.ts` in the frontend:

- `GET /runs/recent`, `POST /runs` `{ prompt }` → `{ runId }`
- `GET /openings`, `POST /openings`
- `GET /workspace/{id}`, `POST /workspace/{id}/approval` `{ decision, note }`
- `POST /work-test/format`, `GET /work-test/submission`, `POST /work-test/grade`
- `GET /board`, `POST /board/move`
- `GET /candidates/{id}`
- `GET /office`
- `POST /student/match`, `POST /student/rewrite` (send already-parsed text; the browser still reads PDF/DOCX)
- `GET /events`, `GET /events/stream` (SSE)
- `POST /hiring/tests/send`, `GET /public/tests/{token}`, `POST /public/tests/{token}/submit`
- `POST /hiring/review`, `POST /hiring/reminders/run`
- `POST /hiring/rounds`, `POST /hiring/rounds/result`
- `GET /company`, `PUT /company`, `POST /candidates/{id}/contact`
- `POST /hiring/offer/send`, `POST /hiring/joined`, `GET /hiring/inbox`
- `GET /agents`, `POST /agents/{name}/run`, `POST /agents/hiring/resume`

## Deploy

**Render (free):** this folder has `render.yaml`. Connect the GitHub repo, set the root directory to `backend` if the blueprint is not used, add env vars, and set `FRONTEND_ORIGIN` to the Vercel site.

**Hugging Face Space (Docker):** create a Docker Space and point it at this `Dockerfile`. Set `PORT=7860` if the Space expects that port. Add the same env vars in the Space settings. Use the Space URL as `NEXT_PUBLIC_API_URL`.

## Project layout

```
backend/
  app/
    main.py             FastAPI app
    schemas.py          Pydantic models (camelCase, matches the frontend)
    llm/                Gemini, Groq, deterministic offline fallback
    integrations/       Crustdata + Olostep HTTP adapters
    agents/             Registry, tools, LangGraph hiring graph, runner
    db/                 SQLite or Supabase REST
    routers/            HTTP + SSE
    fixtures/           Labelled demo data and the skills dictionary
  supabase/schema.sql
  tests/
```
