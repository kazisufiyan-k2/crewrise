# Deploying RiseCrew and submitting Edition 01

Team notes for hosting a public demo and for the Homingo Hackathon Edition 01 submission. Env values belong in the host’s secret store. This file lists **names only**.

## Recommended path

**For judges, deploy the frontend in demo mode.** Leave `NEXT_PUBLIC_API_URL` empty. The site runs on labelled sample data in the browser. There are no API keys to leak, no model spend, and no vendor calls. This is the safest public demo.

**Frontend host:** [Vercel](https://vercel.com) (Hobby) is the most straightforward free option for this Next.js app. Import the GitHub repo, set no env vars (or only an empty `NEXT_PUBLIC_API_URL`), deploy.

**Cloudflare Pages with OpenNext** is a reasonable alternative if you already want to stay on Cloudflare: `@opennextjs/cloudflare` can adapt a Next.js app for Workers. It is more moving parts than Vercel for Next.js 16, so it is the secondary recommendation, not the default.

**Backend (only if you want a live API):** a free [Render](https://render.com) web service fits the repo’s `render.yaml`. [Railway](https://railway.app) or a [Hugging Face Space](https://huggingface.co/spaces) (Docker) also work. Point `FRONTEND_ORIGIN` at the exact frontend origin and `NEXT_PUBLIC_API_URL` at the API origin, then redeploy the frontend.

If the public site is in **demo mode, you do not need a backend** for judges to walk the HR and student tours.

## Frontend env names

| Name | Notes |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | FastAPI origin, no trailing slash. **Empty = demo mode.** |

## Backend env names

| Name | Notes |
| --- | --- |
| `GEMINI_API_KEY` | Optional. Free-tier Gemini. |
| `GROQ_API_KEY` | Optional. Groq fallback. |
| `GEMINI_MODEL` | Optional override. |
| `GROQ_MODEL` | Optional override. |
| `OLLAMA_BASE_URL` | Optional. Local or private Ollama, e.g. `http://127.0.0.1:11434`. Empty skips Ollama. A public host usually cannot reach your laptop’s Ollama. |
| `OLLAMA_MODEL` | e.g. `llama3.2` |
| `LLM_PROVIDER_ORDER` | Comma-separated: `gemini,groq,ollama` (default) or `ollama` for private local mode. |
| `CRUSTDATA_API_KEY` | Optional. Scout sourcing. |
| `OLOSTEP_API_KEY` | Optional. Proof evidence. |
| `SUPABASE_URL` | Optional. Unset = SQLite. |
| `SUPABASE_SERVICE_KEY` | Optional. |
| `FRONTEND_ORIGIN` | Comma-separated allowed browser origins. Required in live mode. |
| `APP_BASE_URL` | Public site origin used in submit links. No trailing slash. |
| `RESEND_API_KEY` | Optional. Empty = in-app email preview. |
| `RESEND_FROM` | Sender Resend will accept. |
| `SQLITE_PATH` | SQLite file when Supabase is unset. |
| `CHECKPOINT_PATH` | LangGraph checkpoint file. |
| `PORT` | Set by most hosts. |

## Vercel (frontend) steps

1. Push a public GitHub repo (no `.env` files, no keys).
2. New Vercel project from that repo. Framework: Next.js.
3. Do not set `NEXT_PUBLIC_API_URL` for the judge demo. Deploy.
4. Confirm `/`, `/login`, **Try demo as HR** and **Try demo as student** in an incognito window.

To attach a live API later, set `NEXT_PUBLIC_API_URL` to the API origin and redeploy.

## Render (API) steps

From the repo root, the checked-in `render.yaml` defines a Python web service (`rootDir: backend`, `uvicorn app.main:app --host 0.0.0.0 --port $PORT`).

1. Create a Render Blueprint or a Web Service from `backend/`.
2. Set `FRONTEND_ORIGIN` to the Vercel origin.
3. Add only the keys you actually use. The API starts with empty keys and falls back to labelled demo or offline output.
4. Confirm `GET /health`.
5. Put the Render origin into `NEXT_PUBLIC_API_URL` on Vercel and redeploy the frontend.

Persistent disks on free plans are limited. SQLite on a free ephemeral filesystem will reset. Use Supabase if you need the live API to remember state.

## Cloudflare Pages / Workers (OpenNext)

1. Follow the current OpenNext Cloudflare guide for your Next.js version.
2. Build and bind the worker or Pages project.
3. Keep `NEXT_PUBLIC_API_URL` empty for a safe demo, or point it at a separately hosted FastAPI service.
4. Check middleware, image optimisation and Node APIs against OpenNext’s support matrix before relying on this path for the deadline.

## Can a public demo run safely without keys?

**Yes, in frontend demo mode.** No keys are required. The browser uses labelled sample data. That is the recommended judge URL.

If you also host the API:

- Lock `FRONTEND_ORIGIN` to your site.
- Prefer demo or offline fallbacks rather than putting paid keys on a public form.
- Ollama on a laptop is not reachable from a public API unless you expose it; do not expose it.
- This repo does **not** yet ship a production request-rate limiter or abuse shield on the API. The prep kit’s advice still applies: if you host a live version, set a spending limit with each provider and do not advertise an unlocked API. A spending cap and a provider dashboard budget are the practical controls today.

## Homingo Hackathon Edition 01 — what to submit

Sources (official unless marked as kit advice):

- [Edition 01](https://hackathon.homingo.co.in/hackathons/edition-01)
- [How it works](https://hackathon.homingo.co.in/how-it-works)
- [FAQ](https://hackathon.homingo.co.in/faq)
- [Prizes](https://hackathon.homingo.co.in/prizes)
- [Tracks](https://hackathon.homingo.co.in/tracks)
- Prep kit (advice, not rules): [Homingo-Hack-Days-Prep-Kit.pdf](https://download.homingo.co.in/kits/Homingo-Hack-Days-Prep-Kit.pdf)

**Deadline:** submit from the participant dashboard in the window **4 Dec–6 Dec 2026, 11:59 pm IST**. The team captain submits. You can edit until the deadline.

**Required**

- A **public GitHub repository** with a README and setup steps. Open the link logged out to confirm it is public.
- A **short demo video** that shows the project working, as a link (the official examples are YouTube, Loom, or Google Drive with link sharing on).

**Optional**

- A **deployed website** link.
- A **pitch deck** covering problem, approach, architecture and results.

**Dashboard form fields:** official pages describe those artifacts. They do not publish the exact input labels on the dashboard form. Prepare the four items above (repo URL, video URL, optional live URL, optional deck URL). If the form has a short written field, reuse the README tagline and problem paragraph.

**Registration form** (already completed at sign-up, from the FAQ): about you, education, team, track and skills, links, then review.

**Judging (official)**

- Problem fit & impact
- Technical depth
- Reliability & evaluation
- Product & experience
- Demo & communication

Agents-track focus ([Tracks](https://hackathon.homingo.co.in/tracks)): task success on realistic scenarios; sound planning and tool use; safety — limits, confirmations and fallbacks.

**Main prizes** ([Prizes](https://hackathon.homingo.co.in/prizes)): ₹5,000 for the winner; Recommendation Certificates from SurgeLabs for the top three; participation certificates for everyone who submits. Partner perks are listed on the same page.

**Ollama prize:** as of the 2 Dec 2026 fetch of the official Prizes page, **Homingo does not list a separate Ollama prize or criteria**. RiseCrew still includes a real Ollama provider so the crew can run locally (privacy and zero cost). Do not claim an Ollama award that is not on that page.

**Best use of Olostep** (this is listed): build a useful project using Olostep; post about it on LinkedIn or X and tag Olostep; Olostep picks winners from those posts. Prizes: 1st $100 + 1M credits (1 month), 2nd $50, 3rd $25. Proof already uses Olostep for claim and portfolio evidence. A public post is a separate step if the team wants this prize.

The prep kit also mentions an online demo day on 19 Dec. The official How it works timeline lists shortlisting 7–12 Dec and results 21 Dec 2026, and does not name a 19 Dec finals slot on the version fetched. Treat the official pages as the source of record.

## Before the demo and the video

- Seeded demo data is already in the app. Prefer **Try demo as HR** and **Try demo as student**. Do not click anything marked Phase 2 — those controls are not live.
- Record in an incognito window. Keep keys and `.env` off the screen.
- Official requirement: a short video that shows the project working. **Kit advice (not an official cap): 2–3 minutes**, problem in one line, then one real task start to finish.
- Shot list and spoken path: [DEMO_SCRIPT.md](DEMO_SCRIPT.md).
- If you host a live API, confirm `/health` and that `FRONTEND_ORIGIN` matches the site you will show.
- No secrets in the repo. If a key was ever committed, rotate it; deleting the file does not remove it from git history (prep kit advice).

## Pitch deck (optional)

If you add a short deck, official guidance is: problem, approach, architecture, results. One honest architecture slide and a screenshot of the board plus CV & Match is enough. Do not invent metrics.
