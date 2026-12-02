"""Student accounts, proof profiles, matches and applications.

Stored in the same SQLite file as the rest of the local API. Registered students
who are open to work are also upserted as candidates when Scout searches.
"""

from __future__ import annotations

import base64
import hashlib
import re
import secrets
from datetime import datetime, timezone
from typing import Any
from uuid import uuid4

import httpx

from app.schemas import Candidate, Reason
from app.timeutil import iso, now_ist

PORTAL_SQL = """
create table if not exists portal_users (
  id text primary key,
  email text unique not null,
  name text not null,
  role text not null,
  salt text not null,
  password_hash text not null,
  created_at text not null
);
create table if not exists portal_sessions (
  token_hash text primary key,
  user_id text not null,
  created_at text not null
);
create table if not exists student_profiles (
  user_id text primary key,
  data text not null
);
create table if not exists applications (
  id text primary key,
  user_id text not null,
  job_id text not null,
  candidate_id text not null,
  role text not null,
  status text not null,
  events text not null,
  score integer,
  review text,
  letter text,
  decision text,
  submit_token text,
  deadline_at text,
  created_at text not null
);
create table if not exists student_notices (
  id text primary key,
  user_id text not null,
  text text not null,
  href text,
  created_at text not null
);
"""

LEARN = {
    "python": [("Python tutorial", "https://docs.python.org/3/tutorial/")],
    "pytorch": [("PyTorch tutorials", "https://docs.pytorch.org/tutorials/")],
    "docker": [("Docker getting started", "https://docs.docker.com/get-started/")],
    "sql": [("SQLBolt", "https://sqlbolt.com/"), ("PostgreSQL tutorial", "https://www.postgresql.org/docs/current/tutorial.html")],
    "react": [("React learn", "https://react.dev/learn")],
    "typescript": [("TypeScript handbook", "https://www.typescriptlang.org/docs/handbook/intro.html")],
    "javascript": [("MDN JavaScript", "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide")],
    "git": [("Git book", "https://git-scm.com/book/en/v2")],
    "tally": [("Tally learning", "https://help.tallysolutions.com/")],
    "gst": [("GST portal help", "https://www.gst.gov.in/help")],
    "figma": [("Figma guide", "https://help.figma.com/")],
}


def _sql():
    from app.pipeline import db

    conn = db()
    conn.conn.executescript(PORTAL_SQL)
    conn.conn.commit()
    return conn


def _dump(value: Any) -> str:
    import json

    return json.dumps(value)


def _load(value: Any, default: Any) -> Any:
    import json

    if not value:
        return default
    if isinstance(value, (dict, list)):
        return value
    try:
        return json.loads(value)
    except (TypeError, ValueError):
        return default


def _hash_pw(password: str, salt: str | None = None) -> tuple[str, str]:
    salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), 120_000).hex()
    return salt, digest


def _token_hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def signup(*, email: str, password: str, name: str, role: str) -> dict[str, Any]:
    email = email.strip().lower()
    if role not in {"student", "hr"}:
        raise ValueError("Role must be student or hr.")
    if "@" not in email or len(password) < 8 or not name.strip():
        raise ValueError("Need a name, email and a password of 8 or more characters.")
    if _sql().query_one("select id from portal_users where email = ?", (email,)):
        raise ValueError("An account with this email already exists.")
    user_id = uuid4().hex[:12]
    salt, digest = _hash_pw(password)
    now = iso()
    _sql().execute(
        "insert into portal_users (id, email, name, role, salt, password_hash, created_at) values (?, ?, ?, ?, ?, ?, ?)",
        (user_id, email, name.strip(), role, salt, digest, now),
    )
    if role == "student":
        _sql().execute(
            "insert into student_profiles (user_id, data) values (?, ?)",
            (user_id, _dump(_blank_profile(name.strip()))),
        )
    return _issue(user_id)


def login(*, email: str, password: str) -> dict[str, Any]:
    row = _sql().query_one("select * from portal_users where email = ?", (email.strip().lower(),))
    if not row:
        raise ValueError("Email or password is wrong.")
    _, digest = _hash_pw(password, row["salt"])
    if digest != row["password_hash"]:
        raise ValueError("Email or password is wrong.")
    if row["email"] == DEMO_EMAIL:
        # Judges share one demo account. Every login starts from the same clean story.
        try:
            reset_demo_student(row["id"])
        except Exception:  # noqa: BLE001
            pass
    return _issue(row["id"])


def _issue(user_id: str) -> dict[str, Any]:
    token = secrets.token_urlsafe(24)
    _sql().execute(
        "insert into portal_sessions (token_hash, user_id, created_at) values (?, ?, ?)",
        (_token_hash(token), user_id, iso()),
    )
    user = user_by_token(token)
    return {"token": token, "user": user}


def user_by_token(token: str) -> dict[str, Any] | None:
    if not token:
        return None
    row = _sql().query_one(
        """
        select u.id, u.email, u.name, u.role from portal_sessions s
        join portal_users u on u.id = s.user_id
        where s.token_hash = ?
        """,
        (_token_hash(token),),
    )
    if not row:
        return None
    return {"id": row["id"], "email": row["email"], "name": row["name"], "role": row["role"]}


def user_from_header(header: str | None) -> dict[str, Any] | None:
    if not header or not header.lower().startswith("bearer "):
        return None
    return user_by_token(header.split(" ", 1)[1].strip())


def _blank_profile(name: str) -> dict[str, Any]:
    return {
        "name": name,
        "skills": [],
        "github": "",
        "linkedin": "",
        "portfolio": "",
        "targets": [],
        "city": "",
        "availability": "",
        "salary": "",
        "openToWork": False,
        "headline": "",
        "about": "",
        "phone": "",
        "education": {},
        "experience": [],
        "projects": [],
        "certifications": [],
        "languages": [],
        "cvText": "",
        "cvName": "",
        "cvKind": "",
        "cvNote": "",
        "cvChoice": "",
        "hiredRole": "",
        "savedRoles": [],
        "skillLevels": {},
        "proof": None,
    }


def _raw_profile(user_id: str) -> dict[str, Any]:
    row = _sql().query_one("select data from student_profiles where user_id = ?", (user_id,))
    return _load(row["data"], _blank_profile("")) if row else _blank_profile("")


def _email(user_id: str) -> str:
    row = _sql().query_one("select email from portal_users where id = ?", (user_id,))
    return (row["email"] if row else "") or ""


def get_profile(user_id: str) -> dict[str, Any]:
    data = _raw_profile(user_id)
    data["hasCv"] = bool(data.get("cvFile") or data.get("cvText"))
    data.pop("cvFile", None)
    data["email"] = _email(user_id)
    data["strength"] = strength(data)
    data["tips"] = rise_tips(data)
    return data


def _lists(patch: dict[str, Any], key: str, fields: tuple[str, ...], limit: int) -> list[dict[str, str]] | None:
    if key not in patch or not isinstance(patch[key], list):
        return None
    out = []
    for item in patch[key][:limit]:
        if not isinstance(item, dict):
            continue
        out.append({name: str(item.get(name) or "").strip()[:240] for name in fields})
    return [row for row in out if any(row.values())]


def _http_url(value: str) -> str:
    text = (value or "").strip()
    if not text:
        return ""
    if not re.match(r"^https?://[^\s]+$", text):
        raise ValueError("Project links must start with http:// or https://.")
    return text[:300]


def normalize_phone(raw: str) -> str:
    digits = re.sub(r"\D", "", raw or "")
    if digits.startswith("91") and len(digits) == 12:
        digits = digits[2:]
    if len(digits) == 10 and digits[0] in "6789":
        return "+91" + digits
    raise ValueError("Use a 10-digit Indian mobile number.")


def save_profile(user_id: str, patch: dict[str, Any]) -> dict[str, Any]:
    current = _raw_profile(user_id)
    for key in ("name", "github", "linkedin", "portfolio", "city", "availability", "salary", "headline", "about", "workMode"):
        if key in patch and patch[key] is not None:
            current[key] = str(patch[key]).strip()[:2000]
    if "phone" in patch:
        current["phone"] = normalize_phone(str(patch["phone"])) if str(patch.get("phone") or "").strip() else ""
    if "languages" in patch and isinstance(patch["languages"], list):
        current["languages"] = [str(s).strip() for s in patch["languages"] if str(s).strip()][:8]
    if "education" in patch and isinstance(patch["education"], dict):
        current["education"] = {k: str(patch["education"].get(k) or "").strip()[:120] for k in ("school", "degree", "branch", "year", "cgpa")}
    for key, fields, limit in (
        ("experience", ("company", "role", "type", "start", "end", "location", "dates", "description"), 8),
        ("projects", ("name", "title", "overview", "description", "tech", "github", "live", "link", "dates"), 8),
        ("certifications", ("name", "issuer", "year"), 8),
    ):
        rows = _lists(patch, key, fields, limit)
        if rows is not None:
            if key == "projects":
                for row in rows:
                    for link_key in ("github", "live", "link"):
                        if row.get(link_key):
                            row[link_key] = _http_url(row[link_key])
            current[key] = rows
    if "skills" in patch and isinstance(patch["skills"], list):
        current["skills"] = [str(s).strip() for s in patch["skills"] if str(s).strip()][:20]
    if "targets" in patch and isinstance(patch["targets"], list):
        current["targets"] = [str(s).strip() for s in patch["targets"] if str(s).strip()][:8]
    if "openToWork" in patch:
        current["openToWork"] = bool(patch["openToWork"])
    if "savedRoles" in patch and isinstance(patch["savedRoles"], list):
        current["savedRoles"] = [str(s).strip() for s in patch["savedRoles"] if str(s).strip()][:30]
    if "skillLevels" in patch and isinstance(patch["skillLevels"], dict):
        current["skillLevels"] = {str(k)[:40]: str(v)[:20] for k, v in list(patch["skillLevels"].items())[:20]}
    if patch.get("cvText"):
        current["cvText"] = str(patch["cvText"])[:20000]
        from app.fixtures.skills import SKILLS, mentions

        found = [s.name for s in SKILLS if mentions(current["cvText"], s)]
        have = {s.lower() for s in current["skills"]}
        for name in found:
            if name.lower() not in have:
                current["skills"].append(name)
                have.add(name.lower())
    for extra in ("strength", "tips", "hasCv"):
        current.pop(extra, None)
    _sql().execute(
        "insert into student_profiles (user_id, data) values (?, ?) on conflict(user_id) do update set data = excluded.data",
        (user_id, _dump(current)),
    )
    if "phone" in patch:
        _push_phone(user_id, current.get("phone") or "")
    return get_profile(user_id)


def _push_phone(user_id: str, phone: str) -> None:
    from app.db.store import get_store

    rows = _sql().query("select candidate_id from applications where user_id = ?", (user_id,))
    store = get_store()
    for row in rows:
        cand = store.get_candidate(row["candidate_id"])
        if not cand:
            continue
        cand.whatsapp = phone or None
        store.upsert_candidate(cand)


_ROLE_SKILLS = (
    ("engineer", "AI Engineer", ["Python", "PyTorch", "Hugging Face", "RAG"]),
    ("frontend", "Frontend Developer", ["React", "TypeScript", "Next.js", "Accessibility"]),
    ("design", "UI/UX Designer", ["Figma", "Design systems", "User research", "Prototyping"]),
    ("market", "Digital Marketer", ["SEO", "Google Ads", "Campaign planning", "Analytics"]),
    ("account", "Accountant", ["Tally Prime", "GST returns", "Bank reconciliation", "Excel"]),
)


def _has_skill(have: list[str], skill: str) -> bool:
    needle = skill.lower()
    return any(needle in name or name in needle for name in have)


def rise_tips(data: dict[str, Any]) -> list[str]:
    gaps = [item["label"] for item in strength(data)["items"] if not item["done"]]
    known = [str(s).lower() for s in (data.get("skills") or [])]
    aimed = " ".join(data.get("targets") or []).lower()
    skill_tips: list[str] = []
    for word, title, skills in _ROLE_SKILLS:
        if word not in aimed:
            continue
        for skill in skills:
            if _has_skill(known, skill):
                continue
            skill_tips.append(f"Learn {skill} to raise your match for {title}.")
            if len(skill_tips) >= 2:
                break
        break
    return gaps + skill_tips


def strength(data: dict[str, Any]) -> dict[str, Any]:
    """Naukri-style profile strength. Mirrors strengthOf() in src/lib/student-portal/client.ts."""
    edu = data.get("education") or {}
    checks = [
        (bool(data.get("name")), "Add your name", "profile-basics"),
        (bool(data.get("headline")), "Add a headline", "profile-basics"),
        (len(data.get("about") or "") >= 30, "Write a short summary", "profile-basics"),
        (bool(data.get("city")), "Add your city", "profile-basics"),
        (bool(data.get("phone")), "Add a WhatsApp number", "profile-basics"),
        (bool(edu.get("school") and edu.get("degree")), "Add your education", "profile-education"),
        (any(e.get("company") and e.get("role") for e in data.get("experience") or []), "Add an internship or job", "profile-experience"),
        (any(p.get("name") or p.get("title") for p in data.get("projects") or []), "Add a project", "profile-projects"),
        (len(data.get("skills") or []) >= 3, "Add at least 3 skills", "profile-skills"),
        (any(c.get("name") for c in data.get("certifications") or []), "Add a certification", "profile-certifications"),
        (bool(data.get("github")), "Add a public GitHub link", "profile-links"),
        (bool(data.get("linkedin")), "Add a LinkedIn link", "profile-links"),
        (len(data.get("cvText") or "") > 40, "Upload your CV", "profile-cv"),
        (bool(data.get("targets")), "Add a target role", "profile-preferences"),
        (bool(data.get("availability")), "Add your notice period", "profile-preferences"),
        (bool(data.get("openToWork")), "Turn on open to work", "profile-preferences"),
    ]
    done = sum(1 for ok, _, _ in checks if ok)
    nxt = next((label for ok, label, _ in checks if not ok), "Profile is ready for matching")
    return {
        "score": round(100 * done / len(checks)),
        "next": nxt,
        "items": [{"label": label, "done": ok, "section": section} for ok, label, section in checks],
    }


def github_login(url: str) -> str | None:
    match = re.search(r"github\.com/([A-Za-z0-9_.-]+)", url or "")
    if not match:
        return None
    login = match.group(1)
    if login.lower() in {"topics", "features", "settings", "orgs", "marketplace"}:
        return None
    return login


def fetch_repos(login: str) -> tuple[int, list[dict[str, Any]]]:
    res = httpx.get(
        f"https://api.github.com/users/{login}/repos",
        params={"per_page": 30, "sort": "updated", "type": "owner"},
        headers={"User-Agent": "RiseCrew", "Accept": "application/vnd.github+json"},
        timeout=12.0,
    )
    if res.status_code >= 400:
        return res.status_code, []
    body = res.json()
    return res.status_code, body if isinstance(body, list) else []


def _ago(iso_text: str) -> str:
    try:
        dt = datetime.fromisoformat(iso_text.replace("Z", "+00:00"))
    except ValueError:
        return "recently"
    days = (datetime.now(timezone.utc) - dt).days
    if days <= 0:
        return "today"
    if days == 1:
        return "1 day ago"
    return f"{days} days ago"


def proof_github(url: str) -> dict[str, Any]:
    login = github_login(url)
    if not login:
        return {"ok": False, "note": "No GitHub link yet. Add a public profile to verify skills.", "skills": []}
    try:
        status, repos = fetch_repos(login)
    except Exception:  # noqa: BLE001
        return {"ok": False, "note": "GitHub could not be reached. Nothing was invented.", "skills": []}
    if status == 404:
        return {"ok": False, "note": f"GitHub user {login} was not found.", "skills": []}
    if status >= 400 or not repos:
        return {
            "ok": False,
            "note": "No public repositories. Private repositories are not visible to Proof.",
            "skills": [],
        }
    buckets: dict[str, list[str]] = {}
    for repo in repos:
        lang = repo.get("language")
        pushed = repo.get("pushed_at") or ""
        if not lang:
            continue
        buckets.setdefault(str(lang), []).append(pushed)
    skills = []
    for lang, times in list(buckets.items())[:8]:
        latest = max(times) if times else ""
        skills.append({"name": lang, "evidence": f"{lang}, {len(times)} projects, last commit {_ago(latest)}"})
    if not skills:
        return {"ok": True, "note": f"Public repos for {login} list no languages. Nothing else was added.", "skills": []}
    return {"ok": True, "note": f"Checked public GitHub for {login}.", "skills": skills}


def run_proof(user_id: str) -> dict[str, Any]:
    profile = get_profile(user_id)
    proof = proof_github(profile.get("github") or "")
    profile["proof"] = proof
    profile.pop("strength", None)
    _sql().execute("update student_profiles set data = ? where user_id = ?", (_dump(profile), user_id))
    return get_profile(user_id)


def _family(text: str) -> str:
    t = text.lower()
    if any(w in t for w in ("account", "tally", "gst", "finance")):
        return "accounts"
    if any(w in t for w in ("design", "figma", "ui", "ux")):
        return "design"
    if any(w in t for w in ("front", "react", "css", "web")):
        return "frontend"
    if any(w in t for w in ("market", "seo", "ads")):
        return "marketing"
    return "software"


def _learn(skill: str) -> list[dict[str, str]]:
    key = skill.lower()
    for name, links in LEARN.items():
        if name in key:
            return [{"title": t, "url": u} for t, u in links[:2]]
    return [{"title": "freeCodeCamp", "url": "https://www.freecodecamp.org/"}, {"title": "MDN", "url": "https://developer.mozilla.org/"}]


def _match(skills: list[str], needed: list[str]) -> tuple[int, list[str]]:
    if not needed:
        return 60, []
    have = {s.lower() for s in skills}
    missing = [n for n in needed if n.lower() not in have and not any(n.lower() in h or h in n.lower() for h in have)]
    pct = round(100 * (len(needed) - len(missing)) / len(needed))
    return pct, missing


def _profile_skills(data: dict[str, Any]) -> list[str]:
    names = list(data.get("skills") or [])
    for item in (data.get("proof") or {}).get("skills") or []:
        if item.get("name") and item["name"] not in names:
            names.append(item["name"])
    return names


def open_roles(user_id: str) -> list[dict[str, Any]]:
    from app.db.store import get_store

    data = get_profile(user_id)
    skills = _profile_skills(data)
    mine = {row["job_id"] for row in _sql().query("select job_id from applications where user_id = ?", (user_id,))}
    company = _company_name()
    have = [s.lower() for s in skills]
    out = []
    others = []
    for job in get_store().list_jobs():
        title = (job.get("title") or "").strip()
        # A hiring run whose plan never got a real title is not a role a student can apply to.
        if not title or title.lower() in {"new hire", "new role", "hire"}:
            continue
        blob = " ".join(data.get("targets") or []) + " " + " ".join(skills)
        bucket = out
        if data.get("targets") and _family(title) != _family(blob) and _family(title) != _family(" ".join(data.get("targets") or [])):
            bucket = others
        needed = _load(job.get("skills"), [])
        pct, missing = _match(skills, needed if isinstance(needed, list) else [])
        bucket.append(
            {
                "jobId": job["id"],
                "title": title,
                "location": job.get("location") or "",
                "match": pct,
                "missing": [{"skill": m, "links": _learn(m)} for m in missing[:4]],
                "applied": job["id"] in mine,
                "company": company,
                "type": job.get("type") or "",
                "salary": job.get("salary") or "",
                "posted": _posted(job.get("created_at") or job.get("updated_at") or ""),
                "skills": [{"name": str(n), "have": _has_skill(have, str(n))} for n in (needed if isinstance(needed, list) else [])][:8],
            }
        )
    out.sort(key=lambda r: r["match"], reverse=True)
    # Roles outside the student's field still show, after the close matches, so the wall is never empty.
    others.sort(key=lambda r: r["match"], reverse=True)
    return out + others


def _company_name() -> str:
    try:
        from app.pipeline import get_company

        name = (get_company() or {}).get("name")
        return str(name) if name else "Hiring team"
    except Exception:  # noqa: BLE001
        return "Hiring team"


def _posted(iso_text: str) -> str:
    if not iso_text:
        return ""
    try:
        then = datetime.fromisoformat(str(iso_text).replace("Z", "+00:00"))
        if then.tzinfo is None:
            then = then.replace(tzinfo=timezone.utc)
        days = (datetime.now(timezone.utc) - then).days
    except ValueError:
        return ""
    if days <= 0:
        return "Posted today"
    if days == 1:
        return "Posted 1 day ago"
    return f"Posted {days} days ago"


def _candidate_id(user_id: str, job_id: str) -> str:
    # Full job id: several hires share the same title prefix, so [:8] collided.
    return f"reg-{user_id}-{job_id}"


def _ensure_candidate(user_id: str, job_id: str, role: str) -> str:
    from app.db.store import get_store

    data = get_profile(user_id)
    skills = _profile_skills(data)
    needed = []
    job = get_store().get_job(job_id)
    if job:
        needed = _load(job.get("skills"), []) or []
    pct, _missing = _match(skills, needed if isinstance(needed, list) else [])
    cid = _candidate_id(user_id, job_id)
    existing = get_store().get_candidate(cid)
    if existing:
        return cid
    name = data.get("name") or "Student"
    parts = name.split()
    initials = (parts[0][0] + parts[-1][0]).upper() if parts else "ST"
    cand = Candidate(
        id=cid,
        name=name,
        initials=initials,
        city=data.get("city") or "",
        headline=role,
        experience="RiseCrew profile",
        match=pct or 70,
        blind_score=max((pct or 70) - 3, 50),
        stage="sourced",
        source="RiseCrew",
        badges=["RiseCrew registered"],
        skills=skills[:8],
        why=[Reason(kind="info", text="Registered on RiseCrew and open to work")],
        github=data.get("github") or None,
        linkedin=data.get("linkedin") or None,
        whatsapp=data.get("phone") or None,
        cv=data.get("portfolio") or None,
        hue=abs(hash(name)) % 320,
        job_id=job_id,
        data_source="demo",
    )
    get_store().upsert_candidate(cand)
    return cid


def apply(user_id: str, job_id: str) -> dict[str, Any]:
    from app.db.store import get_store

    job = get_store().get_job(job_id)
    if not job:
        raise ValueError("That role is not open.")
    existing = _sql().query_one(
        "select id from applications where user_id = ? and job_id = ?",
        (user_id, job_id),
    )
    if existing:
        raise ValueError("You already applied to this role.")
    role = job.get("title") or "Role"
    cid = _ensure_candidate(user_id, job_id, role)
    app_id = uuid4().hex[:12]
    events = [{"status": "applied", "label": "Applied", "at": iso()}]
    _sql().execute(
        """
        insert into applications (id, user_id, job_id, candidate_id, role, status, events, created_at)
        values (?, ?, ?, ?, ?, 'applied', ?, ?)
        """,
        (app_id, user_id, job_id, cid, role, _dump(events), iso()),
    )
    _notify(user_id, f"{role}: application sent. The hiring team will review it.", f"/student/applications/{app_id}")
    return _public_app(_sql().query_one("select * from applications where id = ?", (app_id,)))


STAGE_STATUS = {
    "sourced": ("shortlisted", "Shortlisted"),
    "test-sent": ("test_sent", "Task sent"),
    "worktest": ("test_sent", "Task sent"),
    "submitted": ("under_review", "Under review"),
    "ai-reviewed": ("under_review", "Under review"),
    "verified": ("under_review", "Under review"),
    "technical": ("technical", "Technical round"),
    "interview": ("technical", "Technical round"),
    "hr": ("hr", "HR round"),
    "offer": ("offer", "Offer"),
    "joined": ("joined", "Joined"),
}


def on_stage_change(candidate_id: str, stage: str) -> None:
    mapped = STAGE_STATUS.get(stage)
    if not mapped:
        return
    row = _sql().query_one(
        "select * from applications where candidate_id = ? order by created_at desc limit 1",
        (candidate_id,),
    )
    if not row or row["status"] == mapped[0]:
        return
    # The first board column is where applicants land. That is not a shortlist decision.
    if stage == "sourced" and row["status"] == "applied":
        return
    if row["status"] == "withdrawn":
        return
    events = _load(row["events"], [])
    events.append({"status": mapped[0], "label": mapped[1], "at": iso()})
    token, deadline = row.get("submit_token"), row.get("deadline_at")
    if mapped[0] == "test_sent":
        asg = _sql().query_one(
            "select token, deadline_at from assignments where candidate_id = ? order by created_at desc limit 1",
            (candidate_id,),
        )
        if asg:
            token, deadline = asg["token"], asg["deadline_at"]
    _sql().execute(
        "update applications set status = ?, events = ?, submit_token = ?, deadline_at = ? where id = ?",
        (mapped[0], _dump(events), token, deadline, row["id"]),
    )
    _notify(row["user_id"], f"{row['role']}: {mapped[1]}.", f"/student/applications/{row['id']}")
    if mapped[0] == "joined":
        mark_unavailable(row["user_id"], row["role"])


def record_score(candidate_id: str, role: str, score: int, summary: str) -> None:
    row = _sql().query_one(
        "select id, user_id, role from applications where candidate_id = ? order by created_at desc limit 1",
        (candidate_id,),
    )
    if not row:
        return
    _sql().execute(
        "update applications set score = ?, review = ? where id = ?",
        (score, summary[:500], row["id"]),
    )


def remember_letter(candidate_id: str, letter: str) -> None:
    _sql().execute(
        "update applications set letter = ? where candidate_id = ? and status = 'offer'",
        (letter, candidate_id),
    )


def mark_rejected(candidate_id: str) -> None:
    row = _sql().query_one(
        "select * from applications where candidate_id = ? order by created_at desc limit 1",
        (candidate_id,),
    )
    if not row or row["status"] in {"joined", "rejected"}:
        return
    events = _load(row["events"], [])
    events.append({"status": "rejected", "label": "Rejected", "at": iso()})
    _sql().execute(
        "update applications set status = 'rejected', events = ? where id = ?",
        (_dump(events), row["id"]),
    )
    _notify(row["user_id"], f"{row['role']}: this application was closed.", f"/student/applications/{row['id']}")


def decide(user_id: str, app_id: str, decision: str) -> dict[str, Any]:
    from app.db.store import get_store

    if decision not in {"accept", "decline"}:
        raise ValueError("Choose accept or decline.")
    row = _sql().query_one("select * from applications where id = ? and user_id = ?", (app_id, user_id))
    if not row or row["status"] != "offer":
        raise ValueError("There is no offer to answer.")
    events = _load(row["events"], [])
    if decision == "accept":
        events.append({"status": "joined", "label": "Joined", "at": iso()})
        _sql().execute(
            "update applications set decision = 'accept', status = 'joined', events = ? where id = ?",
            (_dump(events), app_id),
        )
        get_store().move_candidate(row["candidate_id"], "joined")
        mark_unavailable(user_id, row["role"])
    else:
        events.append({"status": "rejected", "label": "Offer declined", "at": iso()})
        _sql().execute(
            "update applications set decision = 'decline', status = 'rejected', events = ? where id = ?",
            (_dump(events), app_id),
        )
        cand = get_store().get_candidate(row["candidate_id"])
        if cand and "Offer declined" not in cand.badges:
            cand.badges = [*cand.badges, "Offer declined"]
            get_store().upsert_candidate(cand)
    return _public_app(_sql().query_one("select * from applications where id = ?", (app_id,)))


def withdraw(user_id: str, app_id: str) -> dict[str, Any]:
    row = _sql().query_one("select * from applications where id = ? and user_id = ?", (app_id, user_id))
    if not row:
        raise ValueError("Application not found.")
    if row["status"] in {"joined", "rejected", "withdrawn", "offer"}:
        raise ValueError("This application can no longer be withdrawn.")
    events = _load(row["events"], [])
    events.append({"status": "withdrawn", "label": "Withdrawn by you", "at": iso()})
    _sql().execute("update applications set status = 'withdrawn', events = ? where id = ?", (_dump(events), app_id))
    _notify(user_id, f"{row['role']}: you withdrew this application.", f"/student/applications/{app_id}")
    return _public_app(_sql().query_one("select * from applications where id = ?", (app_id,)))


def _public_app(row: dict[str, Any] | None) -> dict[str, Any]:
    if not row:
        return {}
    return {
        "id": row["id"],
        "jobId": row["job_id"],
        "candidateId": row["candidate_id"],
        "role": row["role"],
        "status": row["status"],
        "events": _load(row["events"], []),
        "score": row.get("score"),
        "review": row.get("review") or "",
        "letter": row.get("letter") or "",
        "decision": row.get("decision"),
        "submitToken": row.get("submit_token") or "",
        "deadlineAt": row.get("deadline_at") or "",
    }


def list_applications(user_id: str) -> list[dict[str, Any]]:
    rows = _sql().query("select * from applications where user_id = ? order by created_at desc", (user_id,))
    return [_public_app(r) for r in rows]


def notices(user_id: str) -> list[dict[str, Any]]:
    rows = _sql().query(
        "select id, text, href, created_at from student_notices where user_id = ? order by created_at desc limit 20",
        (user_id,),
    )
    return [{"id": r["id"], "text": r["text"], "href": r.get("href") or "", "at": r["created_at"]} for r in rows]


def _notify(user_id: str, text: str, href: str) -> None:
    _sql().execute(
        "insert into student_notices (id, text, user_id, href, created_at) values (?, ?, ?, ?, ?)",
        (uuid4().hex[:12], text, user_id, href, iso()),
    )


def mark_unavailable(user_id: str, role: str) -> None:
    current = _raw_profile(user_id)
    if not current.get("name") and not current.get("skills"):
        return
    current["openToWork"] = False
    current["hiredRole"] = role
    for extra in ("strength", "tips", "hasCv"):
        current.pop(extra, None)
    _sql().execute(
        "insert into student_profiles (user_id, data) values (?, ?) on conflict(user_id) do update set data = excluded.data",
        (user_id, _dump(current)),
    )


def _in_process(user_id: str, job_id: str) -> bool:
    row = _sql().query_one(
        "select id from applications where user_id = ? and job_id != ? and status not in ('joined', 'rejected')",
        (user_id, job_id),
    )
    return bool(row)


def _shortlisted(user_id: str) -> bool:
    return bool(_sql().query_one("select id from applications where user_id = ?", (user_id,)))


def store_cv(user_id: str, *, name: str, kind: str, text: str, file_b64: str) -> dict[str, Any]:
    if len(file_b64) > 1_600_000:
        raise ValueError("That file is too large.")
    kind = kind if kind in {"docx", "pdf", "generated"} else "docx"
    current = _raw_profile(user_id)
    current["cvName"] = (name or "cv").strip()[:120]
    current["cvKind"] = kind
    current["cvText"] = (text or current.get("cvText") or "")[:20000]
    current["cvFile"] = file_b64
    current["cvChoice"] = "original"
    if kind == "pdf":
        current["cvNote"] = "A PDF cannot be edited in place. Rise will keep your wording and build an editable copy."
    else:
        current["cvNote"] = "Original file saved. Styles stay when Rise edits the text."
    _sql().execute(
        "insert into student_profiles (user_id, data) values (?, ?) on conflict(user_id) do update set data = excluded.data",
        (user_id, _dump(current)),
    )
    return get_profile(user_id)


def _offline_cv(text: str, skills: list[str]) -> str:
    base = (text or "").strip()
    extra = [s for s in skills if s and s.lower() not in base.lower()]
    if not extra:
        return base
    if "skill" in base.lower():
        return base + ", " + ", ".join(extra)
    return (base + "\nSkills: " + ", ".join(skills)).strip()


def _patch_docx(raw: bytes, skills: list[str]) -> tuple[bytes, str]:
    import io
    import zipfile
    from xml.etree import ElementTree as ET

    word = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
    ET.register_namespace("w", word)
    try:
        src = zipfile.ZipFile(io.BytesIO(raw))
        xml = src.read("word/document.xml")
    except (zipfile.BadZipFile, KeyError):
        return raw, "This Word file could not be opened. The original was left as-is."
    root = ET.fromstring(xml)
    added = False
    for node in root.iter(f"{{{word}}}t"):
        text = node.text or ""
        missing = [s for s in skills if s.lower() not in text.lower()]
        if text.strip() and missing and ("," in text or any(s.lower() in text.lower() for s in skills)):
            node.text = text.rstrip() + ", " + ", ".join(missing)
            added = True
            break
    if not added:
        return raw, "Could not find a line to edit. Your original Word file is unchanged."
    new_xml = ET.tostring(root, xml_declaration=True, encoding="UTF-8")
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as dst:
        for item in src.infolist():
            data = new_xml if item.filename == "word/document.xml" else src.read(item.filename)
            dst.writestr(item, data)
    return buf.getvalue(), "Rise added your skills inside the existing Word file. Fonts and sections were left as they were."


def polish_cv(user_id: str, skill: str = "") -> dict[str, Any]:
    from app.llm.client import rewrite_resume

    current = _raw_profile(user_id)
    skills = [str(s).strip() for s in (current.get("skills") or []) if str(s).strip()]
    if skill and skill not in skills:
        skills.append(skill.strip())
        current["skills"] = skills
    text = current.get("cvText") or ""
    if not text:
        text = _profile_text(current)
        current["cvKind"] = current.get("cvKind") or "generated"
        current["cvName"] = current.get("cvName") or "RiseCrew-cv.txt"
    offline = _offline_cv(text, skills)
    result, _source = rewrite_resume(text, [{"name": s} for s in skills], offline)
    updated = str(result.get("after_text") or offline)
    # Keep employers the student already wrote. If the model adds a new line that is not a skill, use the offline text.
    if any(line.strip() and line.strip() not in text and not line.lower().startswith("skill") for line in updated.splitlines()):
        fresh = [ln for ln in updated.splitlines() if ln.strip() and ln.strip() not in text and not ln.lower().startswith("skill")]
        known = text + " " + " ".join(skills) + " " + json.dumps(current.get("experience") or [])
        if any(ln for ln in fresh if not any(part.lower() in known.lower() for part in ln.split() if len(part) > 3)):
            updated = offline
    current["cvText"] = updated[:20000]
    note = "Rise polished wording you already had and added only skills you listed."
    if current.get("cvKind") == "docx" and current.get("cvFile"):
        patched, note = _patch_docx(base64.b64decode(current["cvFile"]), skills)
        current["cvFile"] = base64.b64encode(patched).decode()
    elif current.get("cvKind") == "pdf":
        note = "A PDF cannot be edited in place. Rise kept your wording and the skills you added in the text preview."
    current["cvNote"] = note
    current["cvChoice"] = "updated"
    _sql().execute(
        "insert into student_profiles (user_id, data) values (?, ?) on conflict(user_id) do update set data = excluded.data",
        (user_id, _dump(current)),
    )
    return get_profile(user_id)


def _profile_text(data: dict[str, Any]) -> str:
    edu = data.get("education") or {}
    lines = [data.get("name") or "", data.get("headline") or "", data.get("about") or ""]
    if edu.get("school"):
        lines.append(" ".join(str(edu.get(k) or "") for k in ("degree", "branch", "school", "year")))
    for item in data.get("experience") or []:
        lines.append(" ".join(str(item.get(k) or "") for k in ("role", "company", "dates", "description")))
    for item in data.get("projects") or []:
        lines.append(" ".join(str(item.get(k) or "") for k in ("title", "tech", "description")))
    if data.get("skills"):
        lines.append("Skills: " + ", ".join(data["skills"]))
    return "\n".join(line for line in lines if line.strip())


def cv_file(user_id: str, *, for_hr: bool = False) -> dict[str, Any] | None:
    data = _raw_profile(user_id)
    if for_hr:
        if not data.get("openToWork") or not _shortlisted(user_id):
            return None
    if not data.get("cvFile") and not data.get("cvText"):
        return None
    return {
        "name": data.get("cvName") or "cv",
        "kind": data.get("cvKind") or "text",
        "note": data.get("cvNote") or "",
        "text": data.get("cvText") or "",
        "choice": data.get("cvChoice") or "",
        "fileBase64": data.get("cvFile") or "",
    }


def shared_for_hr(user_id: str) -> dict[str, Any] | None:
    data = _raw_profile(user_id)
    if not data.get("openToWork"):
        return None
    scores = _sql().query(
        "select role, score, review from applications where user_id = ? and score is not null",
        (user_id,),
    )
    listed = _shortlisted(user_id)
    return {
        "name": data.get("name"),
        "headline": data.get("headline") or "",
        "about": data.get("about") or "",
        "skills": data.get("skills") or [],
        "skillLevels": data.get("skillLevels") or {},
        "verified": (data.get("proof") or {}).get("skills") or [],
        "github": data.get("github") or "",
        "linkedin": data.get("linkedin") or "",
        "portfolio": data.get("portfolio") or "",
        "targets": data.get("targets") or [],
        "city": data.get("city") or "",
        "availability": data.get("availability") or "",
        "salary": data.get("salary") or "",
        "education": data.get("education") or {},
        "experience": data.get("experience") or [],
        "projects": data.get("projects") or [],
        "languages": data.get("languages") or [],
        "certifications": data.get("certifications") or [],
        "workMode": data.get("workMode") or "",
        "phone": (data.get("phone") or "") if listed else "",
        "email": _email(user_id) if listed else "",
        "cvName": data.get("cvName") or "",
        "cvText": data.get("cvText") or "",
        "whatsapp": (data.get("phone") or "") if listed else "",
        "tests": [{"role": r["role"], "score": r["score"], "review": r["review"] or ""} for r in scores],
    }


def matching_candidates(title: str, skills: list[Any], location: str, job_id: str) -> list[Candidate]:
    rows = _sql().query("select user_id, data from student_profiles")
    skill_names = []
    for item in skills or []:
        if isinstance(item, dict):
            skill_names.append(str(item.get("skill") or item.get("name") or ""))
        else:
            skill_names.append(str(item))
    skill_names = [s for s in skill_names if s]
    out: list[Candidate] = []
    fam = _family(title)
    for row in rows:
        data = _load(row["data"], {})
        if not data.get("openToWork"):
            continue
        blob = " ".join(data.get("targets") or [])
        if _family(blob or title) != fam and _family(" ".join(_profile_skills(data))) != fam:
            continue
        if data.get("targets") and _family(blob) != fam:
            continue
        cid = _ensure_candidate(row["user_id"], job_id, title)
        cand = None
        from app.db.store import get_store

        cand = get_store().get_candidate(cid)
        if cand:
            if _in_process(row["user_id"], job_id) and "In process" not in cand.badges:
                cand.badges = [*cand.badges, "In process"]
                get_store().upsert_candidate(cand)
            out.append(cand)
        existing = _sql().query_one(
            "select id from applications where user_id = ? and job_id = ?",
            (row["user_id"], job_id),
        )
        if not existing:
            app_id = uuid4().hex[:12]
            _sql().execute(
                """
                insert into applications (id, user_id, job_id, candidate_id, role, status, events, created_at)
                values (?, ?, ?, ?, ?, 'shortlisted', ?, ?)
                """,
                (
                    app_id,
                    row["user_id"],
                    job_id,
                    cid,
                    title,
                    _dump([{"status": "shortlisted", "label": "Shortlisted by Scout", "at": iso()}]),
                    iso(),
                ),
            )
    return out


DEMO_EMAIL = "aarav.shah@example.com"

AARAV = {
    "name": "Aarav Shah",
    "city": "Bengaluru",
    "targets": ["AI engineer"],
    "skills": ["Python", "PyTorch", "Hugging Face"],
    "skillLevels": {"Python": "Strong", "PyTorch": "Strong", "Hugging Face": "Working"},
    "github": "https://github.com/huggingface",
    "linkedin": "",
    "portfolio": "https://example.com/aarav-shah",
    "availability": "2 weeks",
    "salary": "18-24 LPA",
    "workMode": "Hybrid",
    "openToWork": True,
    "headline": "AI engineer · PyTorch and Hugging Face",
    "about": "Final-year CS student who builds retrieval tools and small model demos in PyTorch. Just finished an ML internship at Northwind Labs and looking for an AI engineer role from June 2026.",
    "phone": "+919812345670",
    "education": {"school": "Riverside Institute of Technology", "degree": "B.Tech", "branch": "Computer Science", "year": "2026", "cgpa": "8.6"},
    "experience": [
        {"company": "Northwind Labs", "role": "Machine learning intern", "type": "Internship", "start": "Jun 2025", "end": "Aug 2025", "location": "Bengaluru", "description": "Built a retrieval demo over 4,000 product notes with Python and PyTorch.\nCut answer lookup time for the support team from minutes to seconds."},
        {"company": "Campus AI Club", "role": "Workshop lead", "type": "Part-time", "start": "Aug 2024", "end": "Present", "location": "Bengaluru", "description": "Ran 6 hands-on PyTorch workshops for 120+ juniors."},
    ],
    "projects": [
        {"name": "DocFinder", "title": "DocFinder", "overview": "Search over a folder of notes.", "description": "A small retrieval demo over product notes.", "tech": "Python, Hugging Face", "github": "https://github.com/huggingface/transformers", "live": "https://huggingface.co", "link": "https://github.com/huggingface/transformers", "dates": "2025"},
        {"name": "TicketSort", "title": "TicketSort", "overview": "Grouped support notes with a Hugging Face model.", "description": "Classified short support notes into a few topics.", "tech": "Python, PyTorch", "github": "https://github.com/huggingface/datasets", "link": "https://github.com/huggingface/datasets", "dates": "2025"},
    ],
    "certifications": [
        {"name": "Hugging Face NLP Course", "issuer": "Hugging Face", "year": "2025"},
        {"name": "Deep Learning Specialization", "issuer": "DeepLearning.AI", "year": "2024"},
    ],
    "languages": ["English", "Hindi", "Gujarati"],
    "cvName": "Aarav-Shah-CV.txt",
    "cvText": (
        "Aarav Shah, AI engineer in Bengaluru. B.Tech Computer Science, "
        "Riverside Institute of Technology, 2026. Machine learning intern at Northwind Labs. "
        "Projects: DocFinder and TicketSort. Skills: Python, PyTorch, Hugging Face."
    ),
}


def _days_ago(days: float) -> str:
    from datetime import timedelta

    return (now_ist() - timedelta(days=days)).isoformat()


def reset_demo_student(user_id: str) -> None:
    """Put the demo student back to a known state: full profile, three applications, four notices."""
    from datetime import timedelta

    from app.db.store import get_store

    profile = {**_blank_profile("Aarav Shah"), **json_clone(AARAV)}
    _sql().execute(
        "insert into student_profiles (user_id, data) values (?, ?) on conflict(user_id) do update set data = excluded.data",
        (user_id, _dump(profile)),
    )
    _sql().execute("delete from applications where user_id = ?", (user_id,))
    _sql().execute("delete from student_notices where user_id = ?", (user_id,))
    store = get_store()
    seeds = [
        ("ai-blr", "AI Engineer", "technical", [("applied", "Applied", 12), ("test_sent", "Task sent", 10), ("under_review", "Task submitted", 8), ("technical", "Technical round scheduled", 2)], 82, ""),
        ("fe-remote", "Frontend Developer", "test_sent", [("applied", "Applied", 5), ("test_sent", "Task sent", 1.1)], None, (now_ist() + timedelta(days=2)).isoformat()),
        ("design-mum", "UI/UX Designer", "applied", [("applied", "Applied", 0.8)], None, ""),
    ]
    for job_id, role, status, events, score, deadline in seeds:
        if not store.get_job(job_id):
            continue
        app_id = f"demo-{job_id}"
        _sql().execute(
            """
            insert into applications (id, user_id, job_id, candidate_id, role, status, events, created_at, score, review, deadline_at)
            values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            on conflict(id) do update set user_id = excluded.user_id, status = excluded.status, events = excluded.events,
              created_at = excluded.created_at, score = excluded.score, review = excluded.review, deadline_at = excluded.deadline_at
            """,
            (
                app_id, user_id, job_id, _candidate_id(user_id, job_id), role, status,
                _dump([{"status": st, "label": label, "at": _days_ago(d)} for st, label, d in events]),
                _days_ago(events[0][2]), score,
                "Clean retrieval pipeline and honest README. Evaluation could be stronger." if score else "",
                deadline,
            ),
        )
    for text, href, days in (
        ("AI Engineer: your technical round is scheduled. Check the details.", "/student/applications/demo-ai-blr", 2),
        ("Frontend Developer: a work task was sent. Submit it before the deadline.", "/student/applications/demo-fe-remote", 1.1),
        ("UI/UX Designer: application sent. The hiring team will review it.", "/student/applications/demo-design-mum", 0.8),
        ("AI Engineer: Proof reviewed your task. Score 82.", "/student/applications/demo-ai-blr", 8),
    ):
        _sql().execute(
            "insert into student_notices (id, text, user_id, href, created_at) values (?, ?, ?, ?, ?)",
            (uuid4().hex[:12], text, user_id, href, _days_ago(days)),
        )


def json_clone(value: Any) -> Any:
    import json

    return json.loads(json.dumps(value))


def seed_demo() -> None:
    if _sql().query_one("select id from portal_users where email = ?", ("aarav.shah@example.com",)):
        return
    people = [
        ("Aarav Shah", "aarav.shah@example.com", "Bengaluru", ["AI engineer"], ["Python", "PyTorch"], "https://github.com/huggingface", "2 weeks", "18-24 LPA"),
        ("Neha Kapoor", "neha.kapoor@example.com", "Pune", ["Frontend developer"], ["React", "TypeScript"], "https://github.com/vercel", "Immediate", "12-18 LPA"),
        ("Imran Qureshi", "imran.qureshi@example.com", "Surat", ["Accountant"], ["Tally Prime", "GST"], "", "30 days", "25-30k / month"),
        ("Diya Menon", "diya.menon@example.com", "Mumbai", ["UI designer"], ["Figma"], "https://github.com/figma", "1 month", ""),
    ]
    for name, email, city, targets, skills, github, availability, salary in people:
        signup(email=email, password="demo1234", name=name, role="student")
        row = _sql().query_one("select id from portal_users where email = ?", (email,))
        extra = {}
        text = f"{name} {city} " + " ".join(skills)
        if email == "aarav.shah@example.com":
            skills = ["Python", "PyTorch", "Hugging Face"]
            text = (
                "Aarav Shah, AI engineer in Bengaluru. B.Tech Computer Science, "
                "Riverside Institute of Technology, 2026. Machine learning intern at Northwind Labs. "
                "Projects: DocFinder and TicketSort. Skills: Python, PyTorch, Hugging Face."
            )
            extra = {
                "headline": "AI engineer · PyTorch and Hugging Face",
                "about": "I build small model demos and retrieval tools. I just finished a machine learning internship.",
                "phone": "+919812345670",
                "linkedin": "https://www.linkedin.com/in/aarav-shah-demo",
                "portfolio": "https://example.com/aarav-shah",
                "education": {"school": "Riverside Institute of Technology", "degree": "B.Tech", "branch": "Computer Science", "year": "2026", "cgpa": "8.6"},
                "experience": [{"company": "Northwind Labs", "role": "Machine learning intern", "type": "Internship", "start": "Jun 2025", "end": "Aug 2025", "location": "Bengaluru", "description": "Built a retrieval demo over product notes with Python and PyTorch."}],
                "projects": [
                    {"name": "DocFinder", "overview": "Search over a folder of notes.", "tech": "Python, Hugging Face", "github": "https://github.com/huggingface/transformers", "live": "https://huggingface.co"},
                    {"name": "TicketSort", "overview": "Grouped support notes with a Hugging Face model.", "tech": "Python, PyTorch", "github": "https://github.com/huggingface/datasets"},
                ],
                "skillLevels": {"Python": "Strong", "PyTorch": "Strong", "Hugging Face": "Working"},
                "cvName": "Aarav-Shah-CV.txt",
            }
        save_profile(
            row["id"],
            {
                "name": name,
                "city": city,
                "targets": targets,
                "skills": skills,
                "github": github,
                "linkedin": "",
                "availability": availability,
                "salary": salary,
                "openToWork": True,
                "cvText": text,
                **extra,
            },
        )
        if email == DEMO_EMAIL:
            reset_demo_student(row["id"])

