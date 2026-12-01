<div align="center">

# RiseCrew

### Hire by proof, not by resume.

An AI hiring crew for small businesses. Four agents find, test and verify candidates. The owner approves every big step.

Built by **team terise** (Surat) for **Homingo Hack Days 2026 · Agents track**.

</div>

---

## The problem

Small businesses get resumes full of claims nobody can check. There is no HR team, so owners hire on gut feel. Skilled students from tier 3 towns get filtered out by college names and keywords.

## What RiseCrew does

You describe a hire in plain words — an AI engineer, a designer, a marketer, an accountant, or any other role. A crew of AI agents plans it, finds people, writes a work test for that role, checks every resume claim against public evidence, grades the work blind, and stops for your approval before anything important happens.

## Meet the crew

| Agent | Role | What it does | Tools |
| --- | --- | --- | --- |
| **Captain** | Manager Agent | Turns your request into a plan, assigns work to the crew, asks you to approve every big step | LangGraph, Gemini |
| **Scout** | Recruiter Agent | Builds the skills checklist, finds candidates from resumes and Crustdata, writes screening questions and work tests | Crustdata, Gemini |
| **Proof** | Verifier Agent | Checks portfolios and public work with Olostep, flags unclear or false claims, gives a blind fair score, grades work tests | Olostep, Gemini |
| **Rise** | Career Coach Agent | For students: resume vs job match %, missing skills, better resume lines and a learning plan | Gemini |

## Screenshots

> Labelled demo openings span several fields (AI engineer, frontend, design, marketing, accounts) for the sample company **Demo Co.** All names and data are fictional.

| Website home | Meet the crew and the problem |
| --- | --- |
| ![Home](docs/screenshots/home.png) | ![Problem](docs/screenshots/problem.png) |
| **Hiring workspace** | **Hiring Board** |
| ![Workspace](docs/screenshots/workspace.png) | ![Board](docs/screenshots/board.png) |
| **Candidate profile** | **AI Office** |
| ![Candidate](docs/screenshots/candidate.png) | ![Office](docs/screenshots/office.png) |
| **Student: match and choices** | **Student: before and after** |
| ![Student match](docs/screenshots/student-match.png) | ![Student rewrite](docs/screenshots/student-rewrite.png) |
| **For Students page** | **Work test grading** |
| ![For students](docs/screenshots/students-page.png) | ![Work test](docs/screenshots/work-test.png) |

_Demo video link: add here before submission._

## Student flow (Rise)

Open **Student** in the app (or `/app/student`). PDF and DOCX are read in the browser. With the backend connected, Rise can use Gemini for match and rewrite; without it, the local rule-based engine stays on the device.

1. **Add your resume and a job post.** Upload a PDF or DOCX (read with `pdfjs-dist` and `mammoth`) or paste the text. **Try sample** fills both boxes.
2. **See the match.** Rise reads the job post, finds the skills it asks for using a built in skills dictionary (accounts, office tools, tech, business, languages, soft skills) and checks each one on the resume. Each skill is **Matched** (green), **Unclear** (yellow, only mentioned weakly or only a related skill is there) or **Missing** (red). Must have skills count fully, good to have skills count half, unclear counts 40 percent.
3. **You decide.** For each yellow or red skill choose **I have this, add it** (with an optional one line about where you used it) or **I want to learn this**. Rise adds only what you confirm.
4. **Better resume.** Rise builds the After resume side by side with the Before. Added skills go to Skills, and your one line becomes a clean bullet in Experience or Projects. Added lines are highlighted. The new match % counts up.
5. **Download.** **Download PDF** makes a clean one page resume with `jsPDF`. **Download Word** makes a `.docx` with the `docx` package. Skills you want to learn become a simple weekly **Learning plan**.

Code lives in `src/lib/student` (`skills.ts`, `resume.ts`, `analyze.ts`, `rewrite.ts`, `learn.ts`, `parse-file.ts`, `export-pdf.ts`, `export-docx.ts`, `samples.ts`) and the page is `src/app/app/student/page.tsx`. It is rule based on purpose: every result has a plain reason and nothing is invented. A Gemini powered version can replace `analyze` and `rewrite` later.

## Features

**Website**
- Animated hero with the four crew mascots and a mini preview of the real Hiring Board, plus a joined facts strip (no fake numbers)
- Scroll story: problem (with a before and after table), meet the crew (status pills), how it works, product preview, safety, a visual student flow, powered by, FAQ, Hack Days note
- Pages: Home, How it works, For Students, About us (rules, mission, team), Log in
- Rich footer with Product, For Students, Company and Resources

**App** (open with **Try demo**, no login needed)
- **Home**: chat style prompt to describe a hire, suggestion cards, recent runs
- **Openings**: open positions as 3D folder cards, create opening dialog
- **Hiring workspace**: agent chat on the left with live thinking states, work panel on the right (Skills checklist, Candidates, Screening questions, Activity log) and a sticky **Owner approval needed** bar with Approve, Edit and Reject
- **Work test**: your rough notes become a clear task (Goal, Steps, Deliverable, Time, Rubric), then Proof grades a submission with a match % ring, checks and reasons
- **Hiring Board**: drag and drop board with columns Sourced, Test sent, Submitted, AI reviewed, Technical round, HR round, Offer, Joined. Cards show GitHub, LinkedIn and CV icons, plus "Reminder sent 7:10 PM" or "Overdue". Schedule, pass/fail, AI review and the offer live here
- **Candidate profile**: claim check table (verified, unclear, false), portfolio evidence **Checked with Olostep**, separate GitHub, LinkedIn and CV links (LinkedIn uses the Crustdata URL when that search returned one), a contact box for email and WhatsApp, blind fair score with a blind view toggle, work test result, timeline. WhatsApp is a `wa.me` link only. LinkedIn is a profile link only
- **Work test**: Back and Next on the steps. Send prepares an email with the task, a 2 day deadline and a public submit link. With `RESEND_API_KEY` the API sends it through Resend's free tier. Without that key, an in-app email preview is shown and the link still works
- **Candidate submit page** (`/submit/<token>`): not the admin app. The candidate pastes a GitHub repo and uploads a PDF or Word write-up. HR gets an in-app notification
- **AI review**: after submit, Proof reads the public GitHub repo (README, tree, a few key files) and the write-up, then reports what is right, what is missing, code issues, a score and 10 interview questions. The same shape comes back from the offline fallback
- **Rounds**: Technical and HR. Schedule asks for date, time and a Meet link, and prepares an email. HR marks pass or fail with a note. There is no jump straight to an offer
- **What next**: a small popup after each step, for example "Keval passed the test, schedule the Technical round"
- **Company**: name, logo, address and HR name, saved once and used in emails and the offer letter
- **Close**: Captain's summary (rank, test score, round notes, recommendation), then Send offer, then Confirm joined
- **AI Office**: live view of the four agents at their desks, live activity feed, daily safety limits, and an agent vs manual score card (clearly marked Sample)
- **Student (Rise)**: the full flow described above, with PDF and Word download
- Chat and activity times are in IST (Asia/Kolkata), for example "9:51 PM"
- Screening questions each have a one-line "Why we ask this"
- One line description under every page title, a first visit 3 step guide on Home, tooltips on icon buttons, status pills instead of spinners, Cmd/Ctrl + K command palette, skeletons only for real loading, empty states, toasts, page transitions
- Warm cream theme: cream base (#FBF8F3) with white cards, warm neutral borders, ink text and one deep indigo accent. The home page has one dark band (the problem section) for contrast. Agent colors are used only as soft tints for agents
- The app sidebar collapses to an icon rail (Ctrl or Cmd+B). The state is saved. On a phone it slides in from the left

**Safety by design**
- Every big step needs owner approval through a confirmation dialog
- Every AI score or flag has a **Why?** button with reasons
- Blind fair scoring hides name, photo and college
- Daily limits on tests, page reads, searches and messages
- Full activity log with agent, tool and time

## Tech stack

- **Frontend**: Next.js 16 (App Router) + TypeScript + Tailwind CSS v4
- **UI**: shadcn/ui components (generated locally into `src/components/ui`), lucide-react icons, Geist and Instrument Serif fonts
- **Motion**: framer-motion (scroll story, mascot emotions, transitions)
- **Interactions**: @dnd-kit (Hiring Board), cmdk (command palette), sonner (toasts)
- **Student flow**: pdfjs-dist (PDF text), mammoth (DOCX text), jsPDF (PDF file), docx (Word file)
- **Backend**: Python FastAPI + LangGraph (this repo, `backend/`). Gemini with Groq fallback and a deterministic offline mode, Crustdata people search, Olostep scrape/search, optional Resend email, a reminder check, Supabase or local SQLite

## Setup

Requirements: Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. Click **Try demo** to enter the app.

> After pulling v2, run `npm install` again. v2 adds `pdfjs-dist`, `mammoth`, `jspdf` and `docx`.

> **Turbopack and Tailwind note.** `next.config.ts` has a `turbopack.rules["*.css"]` entry that runs `@tailwindcss/turbopack`. Keep it. Without it, `next build` fails with `Can't resolve 'tw-animate-css'`.

Other scripts:

```bash
npm run build   # production build
npm run start   # run the production build
npm run lint    # lint
```

Optional: copy `.env.example` to `.env.local`. Leave `NEXT_PUBLIC_API_URL` empty to use the frontend mock data (demo mode). The only frontend variable name is `NEXT_PUBLIC_API_URL`.

## Backend

The API lives in `backend/`. It is a real working flow, not a fake script: Captain infers the role family, seniority and location from any one-line request, then pauses for your approval. Scout builds a checklist and searches for people with a role-specific query. Proof checks claims against the evidence sources for that field. You approve again before a work test is sent. If a vendor key is missing, that step uses a **labelled demo** result (`source: "demo"`) so the app never crashes. With keys, the same adapters call Gemini, Groq, Crustdata and Olostep for real (`source: "live"`).

PowerShell, from the `backend` folder (Python 3.11+):

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
python -m uvicorn app.main:app --reload --port 8000
```

Then set `NEXT_PUBLIC_API_URL` in `.env.local` to the API origin and restart `npm run dev`. Email, reminders and the public submit link use `RESEND_API_KEY`, `RESEND_FROM` and `APP_BASE_URL` on the API (names only; leave the key empty to preview mail in the app).

Full setup, architecture, live vs demo, deploy (Render free / Hugging Face Space) and the exact list of free keys are in [backend/README.md](backend/README.md).

```powershell
# backend tests (offline, no keys needed)
cd backend
.\.venv\Scripts\Activate.ps1
pytest -q
```


## Folder structure

```
src/
  app/
    (site)/            public website: /, /how-it-works, /students, /about
    login/             log in page (Google button is UI only for now)
    app/               the product, demo mode, no login needed
      page.tsx         Home (chat box)
      openings/        Openings
      workspace/[id]/  Hiring workspace
      work-test/       Work test
      board/           Hiring Board (stages, rounds, review, offer actions)
      candidates/[id]/ Candidate profile
      office/          AI Office
    submit/[token]/    Public candidate submit page (no admin chrome)
      student/         Student (Rise): resume match, rewrite, PDF and Word
  components/
    ui/                shadcn/ui components
    crew/              mascots and agent avatars
    common/            Why? popover, match ring, tooltip, confirm dialog, badges
    student/           resume paper preview
    site/              website sections
    app/               sidebar, top bar, command palette
  lib/
    api.ts             typed API client. Mock data unless NEXT_PUBLIC_API_URL is set
    mock/              all demo data in one place
    student/           Rise engine: skills dictionary, resume parser, match, rewrite, PDF, Word
    agents.ts          crew definitions
    types.ts           shared types
public/mascots/        crew mascot art
backend/               FastAPI + LangGraph API (see backend/README.md)
```

### Plugging in the backend

Every screen reads data through `src/lib/api.ts`. When `NEXT_PUBLIC_API_URL` is set, hiring calls go to FastAPI (send test, public submit, review, reminders, rounds, company, offer). Leave it empty and the same clicks run on data in the browser (`src/lib/hire/store.ts`), including the submit page and the email preview. The student flow still reads PDF and DOCX in the browser.

Hiring close-the-loop on the API: assignments, reminders, rounds and the company profile are stored in SQLite (also when Supabase holds the main candidate rows, so no extra SQL migration is required). A background check sends the reminder email 5 hours before a deadline. Proof's review calls the public GitHub API and then Gemini, Groq, or the offline reviewer.

## AI tools used

- **Grok Bot** assistant: design direction, UI code, backend help and copy
- **Gemini 2.5 Flash** (`google-genai`): primary model for Captain, Scout, Proof and Rise (plans, checklists, questions, claim judgments, grading, resume match)
- **Groq** (`openai/gpt-oss-120b`): free backup if Gemini is unset or fails
- **LangGraph**: Captain's hiring graph, including approval interrupts and resume
- **Crustdata People Search API**: Scout sources candidates (`POST /person/search`)
- **Olostep Search and Scrape APIs**: Proof checks public evidence (`/v1/searches`, `/v1/scrapes`)
- Mascot art for the crew was generated with an AI image tool and cut out for the web

## Roadmap

- [x] Website and full app frontend with demo data
- [x] FastAPI backend with LangGraph manager and approval checkpoints
- [x] Crustdata and Olostep adapters (live with keys, labelled demo without)
- [x] Gemini / Groq prompts for checklist, questions, grading and Why? reasons, plus a no-key offline fallback
- [x] SQLite persistence, with Supabase REST when env is set (`supabase/schema.sql`)
- [ ] Supabase Auth (Google) and resume file storage
- [ ] Evaluation set: agent score vs manual score on real samples
- [ ] Deploy (Vercel for web, Render or Hugging Face Space for the API)

## Team

Team **terise**, Surat, Gujarat.
