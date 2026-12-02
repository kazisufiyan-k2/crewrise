# RiseCrew

**Hire by proof, not by resume.**

An AI hiring crew for small businesses in India, and a career coach for students who have real skills but get filtered out. Captain plans, Scout finds people, Proof checks claims, Rise coaches students. A human approves every message before it goes out.

Built by **team terise** (Kazi Sufiyan) in Surat, Gujarat, for **Homingo Hackathon Edition 01**, Agents track.

**Live demo:** _TODO — paste the public demo URL here before submission._

**Demo video:** _TODO — paste the YouTube, Loom, or Google Drive link here before submission (link sharing on)._

No account is required. Open **Try demo as HR** or **Try demo as student**. Real email, Google and personal accounts are planned for Phase 2.

---

## For judges

This repository is our submission for the Agents track. The sections below map to the published criteria on [Homingo Edition 01](https://hackathon.homingo.co.in/hackathons/edition-01) and the Agents focus on the [Tracks](https://hackathon.homingo.co.in/tracks) page (task success, planning and tool use, safety: limits, confirmations and fallbacks).

| Criterion | Where to look |
| --- | --- |
| Problem fit & impact | [The problem](#the-problem-both-sides), [Why we built this](#why-we-built-this) |
| Technical depth | [How the crew works](#how-the-crew-works), [Architecture](#architecture), [Partner tools](#how-sponsor-tools-are-used) |
| Reliability & evaluation | [How we measure it](#how-we-measure-it-reliability--evaluation), tests under `backend/tests/` |
| Product & experience | [What you can do today](#what-you-can-do-today), [Demo vs live](#demo-vs-live), screenshots below |
| Demo & communication | Video link at the top, [demo script](docs/DEMO_SCRIPT.md), this README |

Agents-track safety is built in: the graph **interrupts for human approval** before a plan or a work test goes out, tool and model failures **fall back** to labelled demo or a deterministic offline plan, and the UI does not break when a key is missing.

---

## The problem, both sides

**Hiring teams and small companies.** A clinic, a textile trader or a five-person startup does not have an HR desk. They drown in resumes, cannot tell a real project from a keyword list, and spend days (and often a recruiter fee) on people who cannot do the work. Claims on a CV are almost never checked against a public repo, a portfolio or a live work test.

**Students, especially from ordinary or tier-3 colleges.** Many have taught themselves for real — open source, internet courses, shipped side projects — and still get dropped by keyword filters and college-name bias. They rarely hear what was missing. A rejected application is a closed door, not feedback.

Both sides lose. Companies hire on gut feel. Capable students never get a fair look.

## Why we built this

Team terise is based in Surat. We have seen hiring from both sides: owners who have to trust a PDF, and students from regular colleges who built skill on their own and still could not get past the first filter. RiseCrew is the product we wanted then — a crew that looks at proof of work, explains the gaps, and keeps a human in charge.

## The solution

Four named agents share one hiring graph and one student path.

| Agent | Role |
| --- | --- |
| **Captain** | Turns a one-line request into a plan, pauses for approval, drafts the offer. Nothing is sent without the owner. |
| **Scout** | Builds a skills checklist, searches for people (Crustdata when a key is set), writes screening questions and a live work test. |
| **Proof** | Checks claims against public evidence (Olostep search and scrape), grades work tests blind, and never presents a guess as a verified fact. |
| **Rise** | Coaches the student: CV & Match, a missing-skill list, a rewrite of skills the student confirmed, and an opt-in talent pool. |

### Hiring (HR)

- Start a hire in plain language. Captain proposes a plan. You approve or edit it.
- **Live work test**, not just a CV screen. Proof grades the submission.
- **Claim check** against public pages and repos, with sources. Empty or unknown stays empty — we do not invent GitHub, phone or evidence.
- **Blind fair score** so the work can be judged before the name leads the decision.
- **Hiring Board** with eight stages: Sourced, Test sent, Submitted, AI reviewed, Technical, HR, Offer, Joined.
- Human approval before any outreach or work-test email. If Resend is unset, the email stays an in-app preview and the submit link still works.

### Students (CV & Match)

- Paste a resume and a job post. Rise shows the match, the missing skills, and a learn list.
- Rewrite uses only skills the student marked as “I have this”. It does not invent experience.
- Opt-in talent pool and a career profile. In this hackathon build, **Try demo as student** opens Aarav Shah’s seeded profile. Personal accounts come in Phase 2.

The public site already tells this student story in the **For students** section, without cluttering the HR hero.

---

## How the crew works

Captain, Scout, Proof and Rise are not four chatbots. They are roles on one LangGraph graph (`backend/app/agents/graph.py`) with a tool registry (`backend/app/agents/tools.py`) and human-in-the-loop interrupts. The Next.js app talks to FastAPI over REST; the AI Office and hiring workspace listen to an **SSE** stream (`backend/app/events.py`, `/events/stream`) so you can watch the crew think without polling.

Every model call goes through `complete_json` in `backend/app/llm/client.py`. The chain is configurable:

1. **Gemini** (free-tier models, short retry on 503/429, then `gemini-2.5-flash` / `gemini-2.0-flash`)
2. **Groq**
3. **Ollama** (local, when `OLLAMA_BASE_URL` is set)
4. A **deterministic offline** planner that still returns a valid plan, checklist, questions, grade or rewrite

Set `LLM_PROVIDER_ORDER=ollama` to run the agents fully locally. Cloud providers are then skipped even if their keys exist, so candidate text stays on your machine. Cost is zero. If Ollama is down, the offline fallback still keeps the product usable.

## Architecture

```mermaid
flowchart TD
  Owner[Owner or student / Next.js] -->|REST + SSE| API[FastAPI]
  API --> Graph[LangGraph hiring graph]
  Graph --> Captain[Captain]
  Graph --> Scout[Scout]
  Graph --> Proof[Proof]
  API --> Rise[Rise student endpoints]
  Captain --> LLM[complete_json]
  Scout --> LLM
  Proof --> LLM
  Rise --> LLM
  LLM --> Gemini[Gemini flash]
  LLM --> Groq[Groq]
  LLM --> Ollama[Ollama local]
  LLM --> Offline[Deterministic offline]
  Scout --> Crustdata[Crustdata people search]
  Proof --> Olostep[Olostep search + scrape]
  Graph -->|interrupt / resume| Owner
  API --> DB[(Supabase Postgres or SQLite)]
  API --> Mail[Resend or in-app preview]
  API --> GitHub[Public GitHub API]
  Graph --> Events[Event bus]
  Events -->|SSE /events/stream| Office[AI Office + workspace]
```

## How sponsor tools are used

These are real adapters with labelled fallbacks. If a key is missing or the vendor errors, the UI shows **demo** data and says so. We never relabel a fallback as a live check.

**Crustdata** — Scout’s people search. `backend/app/integrations/crustdata.py` posts to `https://api.crustdata.com/person/search`. The tool `crustdata.search_people` is registered in `backend/app/agents/tools.py` and called from the hiring graph when Scout sources a role. Mapped fields include name, city, years, GitHub, LinkedIn, email and phone when the API returns them. Empty fields stay empty.

**Olostep** — Proof’s evidence. `backend/app/integrations/olostep.py` calls `POST https://api.olostep.com/v1/searches` and `POST https://api.olostep.com/v1/scrapes`. Tools `olostep.search_web` and `olostep.scrape_url` run when Proof checks a claim or a portfolio URL. The result is attached as evidence with a source URL, or marked demo if the key is absent.

**Gemini and Groq** — default cloud path for every agent JSON task (plans, checklists, claim judgements, grades, CV rewrites).

**Ollama** — the same tasks, on your laptop, via `POST {OLLAMA_BASE_URL}/api/chat`. See [Run fully local with Ollama](#run-fully-local-with-ollama).

**Resend** — optional work-test email. Empty `RESEND_API_KEY` keeps an in-app preview.

**Supabase** — optional persistence. Unset means a local SQLite file.

---

## How we measure it (Reliability & evaluation)

We do not invent success rates. What we can show:

- A **pytest suite** in `backend/tests/` (integrations, graph, student portal, LLM fallbacks including Gemini retry and Ollama order). Run `pytest` from `backend/`.
- **Provider failover** is tested: Gemini 503 retries and falls back to a free model; a down Ollama falls through to offline; `LLM_PROVIDER_ORDER=ollama` never calls Gemini or Groq, even when those keys are set.
- **Safety:** LangGraph interrupts for plan and work-test approval. Outreach is not sent on its own. Student rewrites cannot add unconfirmed skills.
- **Graceful failure:** missing keys, vendor errors and a down model leave the app usable with labelled demo or offline output. The frontend demo mode (`NEXT_PUBLIC_API_URL` empty) runs the full HR and student tours on mock data, with no secrets.

The Homingo prep kit suggests a 10-task eval list in the README. The cases we actually exercise in tests and in the demo path include: plan a hire from a one-line prompt; source people with and without Crustdata; check a claim with and without Olostep; grade a work-test submission; rewrite a resume using only confirmed skills; recover when Gemini returns 503; run private mode so cloud LLMs are not called; keep the UI up when the API is offline.

---

## What you can do today

This is **Phase 1**, the hackathon build.

- Public marketing site, including a scaled Hiring Board mockup of the real in-app UI.
- One-click **Try demo as HR** and **Try demo as student**. No broken signup or Google buttons.
- Hiring workspace, live work test, claim checks, hiring board, openings, AI Office.
- Student CV & Match, profile, applications, notifications.
- Demo mode (frontend only) and live mode (Next.js + FastAPI).

**Phase 2 and after**

- Real authentication: email signup, Google sign-in and personal accounts.
- A fuller candidate portal and ATS-style reporting.
- More agents and deeper eval harnesses.
- Production rate limits and abuse controls on a public live API.

---

## Screenshots

Fresh shots of the product. All people and scores in these images are labelled demo data.

| | |
| --- | --- |
| Public home | ![Home](docs/screenshots/home.png) |
| Hiring Board | ![Hiring Board](docs/screenshots/board.png) |
| Hiring workspace | ![Workspace](docs/screenshots/workspace.png) |
| Candidate | ![Candidate](docs/screenshots/candidate.png) |
| Hiring home | ![Hiring home](docs/screenshots/hiring-home.png) |
| Demo entry | ![Login](docs/screenshots/login.png) |
| AI Office | ![AI Office](docs/screenshots/office.png) |
| CV & Match | ![CV and Match](docs/screenshots/student-match.png) |
| Resume rewrite | ![Rewrite](docs/screenshots/student-rewrite.png) |
| Students | ![Students](docs/screenshots/students-page.png) |

---

## Tech stack

- **Frontend:** Next.js, TypeScript, Tailwind CSS
- **Backend:** FastAPI, LangGraph, SQLite or optional Supabase
- **Models:** Gemini → Groq → Ollama → offline, order set by `LLM_PROVIDER_ORDER`
- **Data and evidence:** Crustdata, Olostep, public GitHub API
- **Email:** Resend, or an in-app preview
- **Live updates:** Server-Sent Events

## Run it locally

You need Node.js 20+ and, for the API, Python 3.11+.

**Frontend (demo mode, no keys, enough for a judge walkthrough)**

```bash
npm install
cp .env.example .env.local
# Leave NEXT_PUBLIC_API_URL empty
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use **Try demo as HR** or **Try demo as student**.

**Backend (live mode)**

```bash
cd backend
python -m venv .venv
# Windows: .\.venv\Scripts\Activate.ps1
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Optional: add keys. The API starts with empty keys.
uvicorn app.main:app --reload --port 8000
```

In `.env.local` set `NEXT_PUBLIC_API_URL=http://localhost:8000` and restart the Next.js app. `FRONTEND_ORIGIN` on the API should include `http://localhost:3000`.

Health: [http://localhost:8000/health](http://localhost:8000/health). OpenAPI: [http://localhost:8000/docs](http://localhost:8000/docs).

Variable names are listed in `.env.example` and `backend/.env.example`. Never commit a filled `.env`. More on hosting: [docs/DEPLOY.md](docs/DEPLOY.md).

## Run fully local with Ollama

This is the private, zero-cost path. Captain, Scout, Proof and Rise all call `complete_json`, so they all use Ollama when you put it first.

1. Install [Ollama](https://ollama.com) and pull a model, for example `ollama pull llama3.2`.
2. Leave the server running (default `http://127.0.0.1:11434`).
3. In `backend/.env`:

```bash
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=llama3.2
LLM_PROVIDER_ORDER=ollama
```

4. Start the API as usual. `GET /health` should report `"primary": "ollama"` and `"local_only": true`.

In this mode the backend will not send prompts to Gemini or Groq, even if those keys are present. Candidate CVs, claim text and work-test answers stay on your machine.

For a fully offline demo of sourcing and evidence as well, leave `CRUSTDATA_API_KEY`, `OLOSTEP_API_KEY` and `RESEND_API_KEY` empty. Scout and Proof then use labelled demo fixtures; email stays an in-app preview; data stays in local SQLite.

To use Ollama only when the cloud path fails, keep the default order:

```bash
LLM_PROVIDER_ORDER=gemini,groq,ollama
```

## Demo vs live

| | Demo mode | Live mode |
| --- | --- | --- |
| How | Leave `NEXT_PUBLIC_API_URL` empty | Point it at the FastAPI origin |
| Data | Labelled sample people and student profile in the browser | API + SQLite or Supabase; vendors when keys work |
| Auth | One-click HR or student demo. No real accounts in Phase 1 | Same demo entries. Email / Google come in Phase 2 |
| Safety | No keys, no outbound vendor calls from the browser | Approvals still required; missing keys fall back to demo or offline |

Sample candidates (Ananya Rao, Kabir Sen, Dev Malhotra, and others) and the student Aarav Shah are **fictional, labelled demo data**. Do not treat them as real people.

## License

© 2026 RiseCrew. All rights reserved. Built by team terise (Kazi Sufiyan) for Homingo Hackathon Edition 01.
