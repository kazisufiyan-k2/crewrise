<p align="center">
  <img src="docs/banner.png" alt="RiseCrew — Hire by proof, not by resume. Scout, Proof, Captain and Rise." width="100%" />
</p>

<p align="center">
  <img alt="Homingo Hackathon Edition 01" src="https://img.shields.io/badge/Homingo_Hackathon-Ed._01-14141F?style=flat-square&labelColor=8f84ff&color=14141F" />
  <img alt="Agents track" src="https://img.shields.io/badge/Track-Agents-22b07d?style=flat-square&labelColor=14141F" />
  <img alt="Problem A2" src="https://img.shields.io/badge/Problem-A2_The_full--stack_AI_firm-d98a07?style=flat-square&labelColor=14141F" />
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white" />
  <img alt="FastAPI" src="https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white" />
  <img alt="LangGraph" src="https://img.shields.io/badge/LangGraph-1C3C3C?style=flat-square" />
  <img alt="Ollama" src="https://img.shields.io/badge/Ollama-local_LLM-eeeeee?style=flat-square&labelColor=14141F" />
  <img alt="Crustdata" src="https://img.shields.io/badge/Crustdata-people_search-4C6EF5?style=flat-square&labelColor=14141F" />
  <img alt="Olostep" src="https://img.shields.io/badge/Olostep-search_+_scrape-E8590C?style=flat-square&labelColor=14141F" />
</p>

<p align="center">
  <strong>Hire by proof, not by resume.</strong><br />
  An AI hiring crew for small businesses in India — and a career coach for students who have real skills but get filtered out.<br />
  Captain plans, Scout finds people, Proof checks claims, Rise coaches students. A human approves every message before it goes out.
</p>

<p align="center">
  Built by <strong>team terise</strong> in Surat, Gujarat, for <a href="https://hackathon.homingo.co.in/">Homingo Hackathon Edition 01</a>, Agents track.
</p>

<p align="center"><strong>Live demo (frontend):</strong> <a href="https://risecrew.risecrew.workers.dev">https://risecrew.risecrew.workers.dev</a> (Cloudflare Workers)</p>

<p align="center"><strong>Backend API:</strong> <a href="https://risecrew-backend-production.up.railway.app">https://risecrew-backend-production.up.railway.app</a> (Railway, FastAPI + LangGraph)</p>

<p align="center"><strong>Database:</strong> SQLite on the Railway backend. Supabase is planned later.</p>

<p align="center"><strong>Demo video:</strong> <a href="https://youtu.be/d6gtS6i-8k8">Watch on YouTube</a> · <strong>Pitch deck:</strong> <a href="https://drive.google.com/file/d/1rn3qIFu2YjYWdB3zUKGrpOW9fnGuIEc7/view?usp=sharing">PDF</a></p>

No account is required. Open the product and use **Try demo as HR** or **Try demo as student**. Real email, Google and personal accounts come in Phase 2.

---

## Track and problem statement

We are submitting in the **Agents** track, official problem **A2 — The full-stack AI firm.**

> The obvious move is to sell AI tools to accountants, lawyers and recruiters. The bigger move is to become the firm. An agent-run company can deliver the service itself: bookkeeping, tax filing, compliance, insurance claims, hiring, customer support, with people only on the decisions that need judgment. These firms can price lower, deliver faster and serve customers no traditional firm would take. We want agents that do the whole job a service firm is paid for, not a step of it.

Source: official [Edition 01 problem statements](https://hackathon.homingo.co.in/problem-statements) (released 21 November 2026).

**Why this problem.** RiseCrew is that firm for hiring. The crew does the work a recruiting desk is paid for — plan the hire, source people, write a live work test, check claims against public evidence, grade the work, draft the offer — and a human stays only on the decisions that need judgment (approving a plan, sending outreach, making the offer). We also coach the student on the other side of the same market, so the firm can develop talent instead of only screening it.

The official statements in our track, for context on what we chose among:

- **A1 — Software built for agents**
- **A2 — The full-stack AI firm** *(this project)*
- **A3 — A personal staff for everyone**

Edition 01 also publishes official statements in **Automation** (B1 Replace a department, not a task; B2 AI for the government office; B3 The AI on-call engineer) and **LLM apps** (C1 The $15-an-hour expert; C2 Voice is the interface; C3 A tutor for every learner). You may also bring your own problem in your track. We chose official A2.

---

## For judges

This is a submission for the **Agents** track. We map to the criteria published on the [Edition 01](https://hackathon.homingo.co.in/) and [Tracks](https://hackathon.homingo.co.in/tracks) pages, including the Agents focus on **task success, planning and tool use, and safety** (limits, confirmations and fallbacks):

| Criterion | Where to look |
| --- | --- |
| Problem fit & impact | [The problem](#the-problem), [Why we built this](#why-we-built-this) |
| Technical depth | [How the crew works](#how-the-crew-works), [Architecture](#architecture), [Partner tools](#how-sponsor-tools-are-used) |
| Reliability & evaluation | [How we measure it](#how-we-measure-it-reliability--evaluation), `backend/tests/` |
| Product & experience | [What you can do today](#what-you-can-do-today), [Demo vs live](#demo-vs-live), [screenshots](#screenshots) |
| Demo & communication | The video link above, [docs/DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md), this README |

Safety in one sentence: the graph **interrupts for human approval** before a plan or work test goes out; tool and model failures fall back to a labelled demo or a deterministic offline plan; the UI does not break when a key is missing.

---

## The problem

Hiring in India has two sides, and both are stuck.

**HR and small companies.** Built for small businesses, startups, and growing teams that need to hire well without a big HR team. They still drown in resumes. They cannot tell a real project from a keyword list. Finding someone takes days and often a recruiter fee. Claims are almost never checked against a repo, a portfolio, or a live work test.

**Students, especially from ordinary and tier-3 colleges.** Many are self-taught: open source, internet courses, shipped side projects. They still get dropped by keyword filters and college-name bias. They get no feedback. A rejection is a closed door.

Both sides lose: the owner hires on gut feel, the student never gets a fair look.

## Why we built this

Team terise is based in Surat, Gujarat. We have seen hiring from both sides: owners who have to trust a PDF, and students from regular colleges who built skill on their own and still could not get past the first filter. RiseCrew is the product we wanted then — a crew that asks for proof of work, explains the gaps, and keeps a human in charge.

---

## Meet the crew

Four named agents share one hiring graph and one student path. They are not four chatbots.

<table>
  <tr>
    <td align="center" width="25%" valign="top">
      <img src="public/mascots/scout-working.png" width="150" alt="Scout, the recruiter" /><br />
      <strong>Scout</strong><br />
      <sub>Recruiter</sub>
    </td>
    <td align="center" width="25%" valign="top">
      <img src="public/mascots/captain-working.png" width="150" alt="Captain, the manager" /><br />
      <strong>Captain</strong><br />
      <sub>Manager</sub>
    </td>
    <td align="center" width="25%" valign="top">
      <img src="public/mascots/proof-working.png" width="150" alt="Proof, the investigator" /><br />
      <strong>Proof</strong><br />
      <sub>Investigator</sub>
    </td>
    <td align="center" width="25%" valign="top">
      <img src="public/mascots/rise-working.png" width="150" alt="Rise, the career coach" /><br />
      <strong>Rise</strong><br />
      <sub>Career coach</sub>
    </td>
  </tr>
  <tr>
    <td valign="top">
      Builds a skills checklist, searches for people (Crustdata when a key is set), writes screening questions and a live work test.
    </td>
    <td valign="top">
      Turns a one-line request into a plan, pauses for approval, drafts the offer. Nothing is sent without the owner.
    </td>
    <td valign="top">
      Checks claims against public evidence (Olostep search and scrape), grades work tests blind, and never presents a guess as a verified fact.
    </td>
    <td valign="top">
      Coaches the student: CV &amp; Match, a missing-skill list, a rewrite of skills the student confirmed, and an opt-in talent pool.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <strong>Use case.</strong> An owner types “Need a data analyst who knows SQL and Power BI.” Scout turns that into a checklist, searches people, and drafts a live work test instead of a keyword screen.
    </td>
    <td valign="top">
      <strong>Use case.</strong> The same one-line request becomes a plan with steps and questions. The graph pauses. The owner approves or edits it before Scout or Proof go further, and before any offer is drafted or sent.
    </td>
    <td valign="top">
      <strong>Use case.</strong> A candidate claims they shipped a RAG assistant. Proof checks the claim against public pages and repos, attaches source URLs, and grades the work test without the name leading the score. Empty or unknown stays empty.
    </td>
    <td valign="top">
      <strong>Use case.</strong> A student pastes a resume and an AI Engineer job post. Rise shows the match, the missing skills, and a learn list, then rewrites only the skills the student marked as “I have this.”
    </td>
  </tr>
  <tr>
    <td valign="top"><strong>Tools.</strong> Skills checklist, <code>crustdata.search_people</code>, screening questions, live work test.</td>
    <td valign="top"><strong>Tools.</strong> LangGraph plan + interrupt, offer draft, human approval before outreach.</td>
    <td valign="top"><strong>Tools.</strong> <code>olostep.search_web</code>, <code>olostep.scrape_url</code>, blind work-test grade, source-backed evidence.</td>
    <td valign="top"><strong>Tools.</strong> CV &amp; Match, missing-skill list, confirmed-skill rewrite, opt-in talent pool.</td>
  </tr>
</table>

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

## Screenshots

The product, in one walkthrough. All people and scores in these images are labelled demo data.

<table>
  <tr>
    <td align="center" width="50%" valign="top">
      <img src="docs/screenshots/home.png" alt="Public home" /><br />
      <sub>Public home — hire by proof, not by resume</sub>
    </td>
    <td align="center" width="50%" valign="top">
      <img src="docs/screenshots/hr-home.png" alt="HR home — Who do you want to hire today?" /><br />
      <sub>HR home — describe the role, Captain plans it</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%" valign="top">
      <img src="docs/screenshots/hr-hiring-workspace.png" alt="Hiring workspace" /><br />
      <sub>Hiring workspace — the crew plans, sources, and drafts</sub>
    </td>
    <td align="center" width="50%" valign="top">
      <img src="docs/screenshots/hr-work-test.png" alt="Work test" /><br />
      <sub>Work test — Scout writes the task, Proof grades it blind</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%" valign="top">
      <img src="docs/screenshots/board.png" alt="Hiring Board with eight stages" /><br />
      <sub>Hiring Board — eight stages, Sourced to Joined</sub>
    </td>
    <td align="center" width="50%" valign="top">
      <img src="docs/screenshots/office.png" alt="AI Office" /><br />
      <sub>AI Office — watch the crew think</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%" valign="top">
      <img src="docs/screenshots/student-match.png" alt="CV and Match" /><br />
      <sub>CV &amp; Match — gap list and confirmed skills only</sub>
    </td>
    <td align="center" width="50%" valign="top">
      <img src="docs/screenshots/student-better-resume.png" alt="Better resume from confirmed skills" /><br />
      <sub>Better resume — only skills marked “I have this”</sub>
    </td>
  </tr>
</table>

> Screenshots are trimmed to the main view. Some pages scroll or have sticky bars, so the full flow is best seen in the live demo and demo video.

<details>
<summary>More screenshots — demo entry, hiring home, students page</summary>

<table>
  <tr>
    <td align="center" width="50%" valign="top">
      <img src="docs/screenshots/login.png" alt="One-click demo entry" /><br />
      <sub>Demo entry — Try demo as HR or student</sub>
    </td>
    <td align="center" width="50%" valign="top">
      <img src="docs/screenshots/hiring-home.png" alt="Hiring home — start a hire in plain language" /><br />
      <sub>Hiring home — start a hire in plain language</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%" valign="top">
      <img src="docs/screenshots/students-page.png" alt="For students page" /><br />
      <sub>Students — the public student story</sub>
    </td>
    <td></td>
  </tr>
</table>

</details>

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

<details>
<summary>Crustdata, Olostep, Gemini, Groq, Ollama, Resend, and Supabase — adapters, file paths, and fallbacks</summary>

**Crustdata** — Scout’s people search. `backend/app/integrations/crustdata.py` posts to `https://api.crustdata.com/person/search`. The tool `crustdata.search_people` is registered in `backend/app/agents/tools.py` and called from the hiring graph when Scout sources a role. Mapped fields include name, city, years, GitHub, LinkedIn, email and phone when the API returns them. Empty fields stay empty.

**Olostep** — Proof’s evidence. `backend/app/integrations/olostep.py` calls `POST https://api.olostep.com/v1/searches` and `POST https://api.olostep.com/v1/scrapes`. Tools `olostep.search_web` and `olostep.scrape_url` run when Proof checks a claim or a portfolio URL. The result is attached as evidence with a source URL, or marked demo if the key is absent.

**Gemini and Groq** — default cloud path for every agent JSON task (plans, checklists, claim judgements, grades, CV rewrites).

**Ollama** — the same tasks, on your laptop, via `POST {OLLAMA_BASE_URL}/api/chat`. See [Run fully local with Ollama](#run-fully-local-with-ollama).

**Resend** — optional work-test email. Empty `RESEND_API_KEY` keeps an in-app preview.

**Supabase** — optional persistence. Unset means a local SQLite file.

</details>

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

## Tech stack

- **Frontend:** Next.js, TypeScript, Tailwind CSS
- **Backend:** FastAPI, LangGraph, SQLite or optional Supabase
- **Models:** Gemini → Groq → Ollama → offline, order set by `LLM_PROVIDER_ORDER`
- **Data and evidence:** Crustdata, Olostep, public GitHub API
- **Email:** Resend, or an in-app preview
- **Live updates:** Server-Sent Events

---

## Run it locally

You need Node.js 20+ and, for the API, Python 3.11+.

<details>
<summary>Frontend demo mode — no keys, enough for a judge walkthrough</summary>

```bash
npm install
cp .env.example .env.local
# Leave NEXT_PUBLIC_API_URL empty
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Use **Try demo as HR** or **Try demo as student**.

</details>

<details>
<summary>Backend live mode — Next.js + FastAPI</summary>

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

</details>

### Run fully local with Ollama

This is the private, zero-cost path. Captain, Scout, Proof and Rise all call `complete_json`, so they all use Ollama when you put it first.

<details>
<summary>Install Ollama, set <code>LLM_PROVIDER_ORDER=ollama</code>, and keep the product fully on your machine</summary>

1. Install [Ollama](https://ollama.com) and pull a model, for example `ollama pull llama3.2`.
2. Leave the server running (default `http://127.0.0.1:11434`).
3. In `backend/.env`:

```bash
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=llama3.2
LLM_PROVIDER_ORDER=ollama
```

4. Start the API as usual. `GET /health` should report `"primary": "ollama"` and `"local_only": true`. Health is also at [http://localhost:8000/health](http://localhost:8000/health).

In this mode the backend will not send prompts to Gemini or Groq, even if those keys are present. Candidate CVs, claim text and work-test answers stay on your machine.

For a fully offline demo of sourcing and evidence as well, leave `CRUSTDATA_API_KEY`, `OLOSTEP_API_KEY` and `RESEND_API_KEY` empty. Scout and Proof then use labelled demo fixtures; email stays an in-app preview; data stays in local SQLite.

To use Ollama only when the cloud path fails, keep the default order (or leave the variable unset):

```bash
LLM_PROVIDER_ORDER=gemini,groq,ollama
```

Ollama is then used only when Gemini and Groq fail or are unset.

</details>

---

## Demo vs live

| | Demo mode | Live mode |
| --- | --- | --- |
| How | Leave `NEXT_PUBLIC_API_URL` empty, then run `npm run dev` | Run FastAPI on port 8000 and point `NEXT_PUBLIC_API_URL` at the FastAPI origin |
| Data | Labelled sample people and student profile in the browser (seeded localStorage for the HR and student tours). Fine for a walkthrough | API + SQLite or optional Supabase; vendors when keys work. Same UI, real graph and tools |
| Auth | One-click **Try demo as HR** or **Try demo as student**. No real accounts in Phase 1. No signup | Same demo entries in this build. Email, Google and personal accounts come in Phase 2 |
| Safety | No keys, no outbound vendor calls from the browser. Mock / labelled demo data, no secrets required | Approvals still required; missing keys fall back to labelled demo or offline |

Sample candidates (Ananya Rao, Kabir Sen, Dev Malhotra, and others) and the student Aarav Shah are **fictional, labelled demo data**. Do not treat them as real people.

---

## Team

**team terise** — Surat, Gujarat.

| | Role |
| --- | --- |
| **Kazi Sufiyan Mohsin** | Captain (AI Engineer) |
| **Ashrafeen Khan** | Member |

---

## License

© 2026 RiseCrew. All rights reserved. Built by team terise for Homingo Hackathon Edition 01.
