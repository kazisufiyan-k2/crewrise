"""Student accounts, proof profiles, matches and applications.

Stored in the same SQLite file as the rest of the local API. Registered students
who are open to work are also upserted as candidates when Scout searches.
"""

from __future__ import annotations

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
        "cvText": "",
        "proof": None,
    }


def get_profile(user_id: str) -> dict[str, Any]:
    row = _sql().query_one("select data from student_profiles where user_id = ?", (user_id,))
    data = _load(row["data"], _blank_profile("")) if row else _blank_profile("")
    data["strength"] = strength(data)
    return data


def save_profile(user_id: str, patch: dict[str, Any]) -> dict[str, Any]:
    current = get_profile(user_id)
    for key in ("name", "github", "linkedin", "portfolio", "city", "availability", "salary"):
        if key in patch and patch[key] is not None:
            current[key] = str(patch[key]).strip()
    if "skills" in patch and isinstance(patch["skills"], list):
        current["skills"] = [str(s).strip() for s in patch["skills"] if str(s).strip()][:20]
    if "targets" in patch and isinstance(patch["targets"], list):
        current["targets"] = [str(s).strip() for s in patch["targets"] if str(s).strip()][:8]
    if "openToWork" in patch:
        current["openToWork"] = bool(patch["openToWork"])
    if patch.get("cvText"):
        current["cvText"] = str(patch["cvText"])[:20000]
        from app.fixtures.skills import SKILLS, mentions

        found = [s.name for s in SKILLS if mentions(current["cvText"], s)]
        have = {s.lower() for s in current["skills"]}
        for name in found:
            if name.lower() not in have:
                current["skills"].append(name)
                have.add(name.lower())
    current.pop("strength", None)
    _sql().execute(
        "insert into student_profiles (user_id, data) values (?, ?) on conflict(user_id) do update set data = excluded.data",
        (user_id, _dump(current)),
    )
    return get_profile(user_id)


def strength(data: dict[str, Any]) -> dict[str, Any]:
    checks = [
        ("name", bool(data.get("name")), "Add your name"),
        ("cv", len(data.get("cvText") or "") > 40, "Upload a CV so skills can be read"),
        ("skills", bool(data.get("skills")), "Add skills"),
        ("github", bool(data.get("github")), "Add a public GitHub link"),
        ("linkedin", bool(data.get("linkedin")), "Add a LinkedIn link"),
        ("city", bool(data.get("city")), "Add your city"),
        ("targets", bool(data.get("targets")), "Add a target role"),
        ("availability", bool(data.get("availability")), "Add availability or notice period"),
        ("open", bool(data.get("openToWork")), "Turn on open to work"),
    ]
    done = sum(1 for _, ok, _ in checks if ok)
    nxt = next((label for _, ok, label in checks if not ok), "Profile is ready for matching")
    return {"score": round(100 * done / len(checks)), "next": nxt}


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
    out = []
    for job in get_store().list_jobs():
        title = job.get("title") or ""
        blob = " ".join(data.get("targets") or []) + " " + " ".join(skills)
        if data.get("targets") and _family(title) != _family(blob) and _family(title) != _family(" ".join(data.get("targets") or [])):
            continue
        needed = _load(job.get("skills"), [])
        pct, missing = _match(skills, needed if isinstance(needed, list) else [])
        out.append(
            {
                "jobId": job["id"],
                "title": title,
                "location": job.get("location") or "",
                "match": pct,
                "missing": [{"skill": m, "links": _learn(m)} for m in missing[:4]],
                "applied": job["id"] in mine,
            }
        )
    out.sort(key=lambda r: r["match"], reverse=True)
    return out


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
    events = [{"status": "shortlisted", "label": "Applied and shortlisted", "at": iso()}]
    _sql().execute(
        """
        insert into applications (id, user_id, job_id, candidate_id, role, status, events, created_at)
        values (?, ?, ?, ?, ?, 'shortlisted', ?, ?)
        """,
        (app_id, user_id, job_id, cid, role, _dump(events), iso()),
    )
    _notify(user_id, f"Applied to {role}. You are on the shortlist.", f"/student/applications/{app_id}")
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


def shared_for_hr(user_id: str) -> dict[str, Any] | None:
    data = get_profile(user_id)
    if not data.get("openToWork"):
        return None
    scores = _sql().query(
        "select role, score, review from applications where user_id = ? and score is not null",
        (user_id,),
    )
    return {
        "name": data.get("name"),
        "skills": data.get("skills") or [],
        "verified": (data.get("proof") or {}).get("skills") or [],
        "github": data.get("github") or "",
        "linkedin": data.get("linkedin") or "",
        "portfolio": data.get("portfolio") or "",
        "targets": data.get("targets") or [],
        "city": data.get("city") or "",
        "availability": data.get("availability") or "",
        "salary": data.get("salary") or "",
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
                "cvText": f"{name} {city} " + " ".join(skills),
            },
        )

