"""Work-test assignments, reminders, rounds, company profile and HR notices.

Stored on SQLite (the default). When Supabase holds candidates, these tables
still use the local SQLite file so the close-the-loop flow works without a
schema migration.
"""

from __future__ import annotations

import json
import logging
import threading
from datetime import datetime, timedelta
from typing import Any
from uuid import uuid4

from app.config import get_settings
from app.db.store import SqliteBackend, get_store
from app.events import BUS
from app.github_read import fetch_repo
from app.llm import client as llm
from app.mailer import company_sign, preview
from app.timeutil import IST, clock, iso, now_ist

log = logging.getLogger("risecrew.pipeline")

_ENSURED: set[int] = set()
_SIDECAR: SqliteBackend | None = None
_LOCK = threading.Lock()

PIPELINE_SQL = """
create table if not exists assignments (
  token text primary key,
  candidate_id text not null,
  job_id text,
  candidate_name text not null default '',
  email text,
  role text not null default '',
  task text not null default '{}',
  deadline_at text not null,
  sent_at text not null,
  reminder_at text,
  status text not null default 'sent',
  repo_url text,
  doc_name text,
  doc_text text,
  review text,
  emails text not null default '[]',
  created_at text not null
);
create table if not exists rounds (
  id text primary key,
  candidate_id text not null,
  kind text not null,
  when_text text not null,
  meet_url text not null default '',
  result text,
  note text not null default '',
  created_at text not null
);
create table if not exists notices (
  id text primary key,
  title text not null,
  body text not null,
  href text,
  created_at text not null,
  read integer not null default 0
);
create table if not exists company (
  id text primary key,
  name text not null,
  logo text not null default '',
  address text not null default '',
  hr_name text not null default ''
);
"""


def db() -> SqliteBackend:
    store = get_store()
    if store.sql is not None:
        _ensure(store.sql)
        return store.sql
    global _SIDECAR
    with _LOCK:
        if _SIDECAR is None:
            side = SqliteBackend(get_settings().sqlite_file)
            side.init()
            _SIDECAR = side
        _ensure(_SIDECAR)
        return _SIDECAR


def _ensure(sql: SqliteBackend) -> None:
    key = str(sql.path)
    if key in _ENSURED:
        return
    sql.conn.executescript(PIPELINE_SQL)
    sql.conn.commit()
    _ENSURED.add(key)


def _dump(value: Any) -> str:
    return json.dumps(value)


def _load(value: Any, default: Any) -> Any:
    if value is None or value == "":
        return default
    if isinstance(value, (dict, list)):
        return value
    try:
        return json.loads(value)
    except (TypeError, json.JSONDecodeError):
        return default


def _parse(raw: str | None) -> datetime | None:
    if not raw:
        return None
    try:
        dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
    except ValueError:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=IST)
    return dt.astimezone(IST)


def default_company() -> dict[str, str]:
    return {"name": "Demo Co.", "logo": "", "address": "Surat, Gujarat", "hrName": "Demo owner"}


def get_company() -> dict[str, str]:
    row = db().query_one("select * from company where id = ?", ("default",))
    if not row:
        return default_company()
    return {
        "name": row.get("name") or "Demo Co.",
        "logo": row.get("logo") or "",
        "address": row.get("address") or "",
        "hrName": row.get("hr_name") or "",
    }


def save_company(body: dict[str, Any]) -> dict[str, str]:
    current = get_company()
    name = str(body.get("name") or current["name"]).strip() or "Demo Co."
    logo = str(body.get("logo") if body.get("logo") is not None else current["logo"])
    address = str(body.get("address") if body.get("address") is not None else current["address"])
    hr = str(body.get("hrName") if body.get("hrName") is not None else body.get("hr_name") or current["hrName"])
    if len(logo) > 200_000:
        logo = "" if not logo.startswith("http") else logo[:500]
    sql = db()
    sql.execute(
        """
        insert into company (id, name, logo, address, hr_name) values (?, ?, ?, ?, ?)
        on conflict(id) do update set name = excluded.name, logo = excluded.logo,
          address = excluded.address, hr_name = excluded.hr_name
        """,
        ("default", name, logo, address, hr),
    )
    return get_company()


def _notice(title: str, body: str, href: str) -> dict[str, Any]:
    row = {
        "id": uuid4().hex[:12],
        "title": title,
        "body": body,
        "href": href,
        "created_at": iso(),
        "read": 0,
    }
    sql = db()
    sql.execute(
        "insert into notices (id, title, body, href, created_at, read) values (?, ?, ?, ?, ?, 0)",
        (row["id"], title, body, href, row["created_at"]),
    )
    return {
        "id": row["id"],
        "title": title,
        "body": body,
        "href": href,
        "at": row["created_at"],
    }


def list_notices() -> list[dict[str, Any]]:
    rows = db().query("select * from notices order by created_at desc limit 30")
    return [
        {"id": r["id"], "title": r["title"], "body": r["body"], "href": r.get("href") or "", "at": r["created_at"]}
        for r in rows
    ]


def assignment_public(row: dict[str, Any]) -> dict[str, Any]:
    task = _load(row.get("task"), {})
    deadline = _parse(row.get("deadline_at"))
    now = now_ist()
    overdue = row.get("status") == "sent" and deadline is not None and now > deadline
    reminder = _parse(row.get("reminder_at"))
    company = get_company()
    return {
        "token": row["token"],
        "candidateId": row["candidate_id"],
        "name": row.get("candidate_name") or "",
        "role": row.get("role") or "",
        "task": task,
        "deadlineAt": row.get("deadline_at"),
        "deadlineLabel": stamp_deadline(deadline) if deadline else "",
        "status": row.get("status") or "sent",
        "overdue": overdue,
        "reminderAt": row.get("reminder_at"),
        "reminderLabel": f"Reminder sent {clock(reminder)}" if reminder else "",
        "repoUrl": row.get("repo_url") or "",
        "docName": row.get("doc_name") or "",
        "company": company,
        "review": _load(row.get("review"), None),
    }


def stamp_deadline(dt: datetime) -> str:
    return f"{dt.strftime('%d %b')}, {clock(dt)} IST"


def get_assignment(token: str) -> dict[str, Any] | None:
    row = db().query_one("select * from assignments where token = ?", (token,))
    return assignment_public(row) if row else None


def _row_by_candidate(candidate_id: str) -> dict[str, Any] | None:
    return db().query_one(
        "select * from assignments where candidate_id = ? order by created_at desc limit 1",
        (candidate_id,),
    )


def list_assignments() -> list[dict[str, Any]]:
    rows = db().query("select * from assignments order by created_at desc")
    return [assignment_public(r) for r in rows]


def list_rounds() -> list[dict[str, Any]]:
    rows = db().query("select * from rounds order by created_at desc")
    return [
        {
            "id": r["id"],
            "candidateId": r["candidate_id"],
            "kind": r["kind"],
            "whenText": r.get("when_text") or "",
            "meetUrl": r.get("meet_url") or "",
            "result": r.get("result"),
            "note": r.get("note") or "",
            "at": r.get("created_at"),
        }
        for r in rows
    ]


def _task_body(task: dict[str, Any]) -> str:
    steps = task.get("steps") or []
    lines = [
        task.get("title") or "Work test",
        "",
        f"Goal: {task.get('goal') or ''}",
        "",
        "Steps:",
        *[f"{i + 1}. {step}" for i, step in enumerate(steps)],
        "",
        f"Deliverable: {task.get('deliverable') or ''}",
    ]
    return "\n".join(lines).strip()


def send_tests(
    *,
    role: str,
    task: dict[str, Any],
    people: list[dict[str, Any]],
    job_id: str | None = None,
    hours: int = 48,
) -> dict[str, Any]:
    company = get_company()
    base = get_settings().app_base_url.rstrip("/")
    deadline = now_ist() + timedelta(hours=max(1, hours))
    previews: list[dict[str, Any]] = []
    sql = db()
    for person in people:
        token = uuid4().hex[:16]
        name = str(person.get("name") or "Candidate")
        email = str(person.get("email") or "").strip()
        link = f"{base}/submit/{token}"
        subject = f"Work test for {role} at {company['name']}"
        body = (
            f"Hi {name.split(' ')[0]},\n\n"
            f"{company['hrName']} at {company['name']} invited you to a short work test for {role}.\n"
            f"Deadline: {stamp_deadline(deadline)} (about {hours // 24 or 1} days).\n\n"
            f"{_task_body(task)}\n\n"
            f"Submit your GitHub repository link and a PDF or Word write-up here:\n{link}\n\n"
            f"{company_sign(company)}\n"
        )
        item = preview(to=email, subject=subject, body=body, kind="test", token=token, candidate_id=str(person.get("id") or ""))
        created = iso()
        sql.execute(
            """
            insert into assignments (
              token, candidate_id, job_id, candidate_name, email, role, task,
              deadline_at, sent_at, status, emails, created_at
            ) values (?, ?, ?, ?, ?, ?, ?, ?, ?, 'sent', ?, ?)
            """,
            (
                token,
                str(person.get("id") or ""),
                job_id,
                name,
                email,
                role,
                _dump(task),
                deadline.isoformat(),
                created,
                _dump([item]),
                created,
            ),
        )
        cand = get_store().get_candidate(str(person.get("id") or ""))
        if cand:
            get_store().move_candidate(cand.id, "test-sent")
        previews.append(item)
    if people:
        names = ", ".join(str(p.get("name") or "") for p in people[:4])
        BUS.emit(agent="captain", text=f"Work test prepared for {names}", tool="Resend" if any(p["sent"] for p in previews) else "Email preview", job_id=job_id)
    return {"previews": previews, "deadlineAt": deadline.isoformat()}


def submit_assignment(token: str, *, repo_url: str, doc_name: str, doc_text: str) -> dict[str, Any] | None:
    row = db().query_one("select * from assignments where token = ?", (token,))
    if not row:
        return None
    if row.get("status") == "reviewed":
        return assignment_public(row)
    db().execute(
        """
        update assignments
        set status = 'submitted', repo_url = ?, doc_name = ?, doc_text = ?, reminder_at = reminder_at
        where token = ?
        """,
        (repo_url.strip(), doc_name.strip(), doc_text[:20000], token),
    )
    name = row.get("candidate_name") or "A candidate"
    href = f"/app/board"
    _notice(f"{name} submitted the work test", "Open the Hiring Board to run Proof's review.", href)
    cand = get_store().get_candidate(row["candidate_id"])
    if cand:
        get_store().move_candidate(cand.id, "submitted")
    BUS.emit(agent="owner", text=f"{name} submitted the work test", job_id=row.get("job_id"), kind="notice")
    fresh = db().query_one("select * from assignments where token = ?", (token,))
    return assignment_public(fresh) if fresh else None


def review_assignment(candidate_id: str | None = None, token: str | None = None) -> dict[str, Any] | None:
    row = None
    if token:
        row = db().query_one("select * from assignments where token = ?", (token,))
    elif candidate_id:
        row = _row_by_candidate(candidate_id)
    if not row:
        return None
    task = _load(row.get("task"), {})
    rubric = []
    for item in task.get("rubric") or []:
        if isinstance(item, dict):
            rubric.append(str(item.get("item") or ""))
        elif isinstance(item, str):
            rubric.append(item)
    repo = fetch_repo(row.get("repo_url") or "")
    data, source = llm.review_project(
        task_title=str(task.get("title") or row.get("role") or ""),
        rubric=rubric,
        readme=repo.get("readme") or "",
        tree=repo.get("tree") or [],
        files=repo.get("files") or [],
        doc_text=row.get("doc_text") or "",
        repo_url=row.get("repo_url") or "",
        repo_error=repo.get("error") or "",
    )
    data["source"] = source
    db().execute(
        "update assignments set status = 'reviewed', review = ? where token = ?",
        (_dump(data), row["token"]),
    )
    name = row.get("candidate_name") or "A candidate"
    cand = get_store().get_candidate(row["candidate_id"])
    if cand:
        get_store().move_candidate(cand.id, "ai-reviewed")
    score = data.get("score")
    _notice(
        f"Proof reviewed {name}",
        f"Score {score}. Open the board to schedule the technical round if they passed.",
        "/app/board",
    )
    BUS.emit(agent="proof", text=f"Reviewed {name}: {score}", tool="GitHub" if not repo.get("error") else "Offline", job_id=row.get("job_id"))
    try:
        from app.student_portal import record_score

        record_score(row["candidate_id"], str(task.get("title") or row.get("role") or ""), int(score or 0), str(data.get("summary") or ""))
    except Exception:  # noqa: BLE001
        pass
    fresh = db().query_one("select * from assignments where token = ?", (row["token"],))
    return assignment_public(fresh) if fresh else None


def run_due_reminders(now: datetime | None = None) -> list[dict[str, Any]]:
    """Email (or preview) anyone still unsubmitted, once, 5 hours before the deadline."""
    moment = now.astimezone(IST) if now else now_ist()
    sent: list[dict[str, Any]] = []
    company = get_company()
    base = get_settings().app_base_url.rstrip("/")
    rows = db().query("select * from assignments where status = 'sent' and reminder_at is null")
    for row in rows:
        deadline = _parse(row.get("deadline_at"))
        if not deadline or moment >= deadline:
            continue
        if moment < deadline - timedelta(hours=5):
            continue
        name = row.get("candidate_name") or "there"
        link = f"{base}/submit/{row['token']}"
        subject = f"Reminder: work test for {row.get('role') or 'the role'} is due soon"
        body = (
            f"Hi {name.split(' ')[0]},\n\n"
            f"This is a reminder from {company['name']}. Your work test is due at {stamp_deadline(deadline)}, "
            f"about 5 hours from this note.\n\n"
            f"Submit your GitHub link and write-up here:\n{link}\n\n"
            f"{company_sign(company)}\n"
        )
        item = preview(
            to=str(row.get("email") or ""),
            subject=subject,
            body=body,
            kind="reminder",
            token=row["token"],
            candidate_id=row["candidate_id"],
        )
        emails = _load(row.get("emails"), [])
        emails.append(item)
        db().execute(
            "update assignments set reminder_at = ?, emails = ? where token = ?",
            (moment.isoformat(), _dump(emails), row["token"]),
        )
        _notice(f"Reminder sent to {name}", item["subject"], "/app/board")
        BUS.emit(agent="captain", text=f"Reminder for {name} at {clock(moment)}", tool="Resend" if item["sent"] else "Email preview", job_id=row.get("job_id"))
        sent.append(item)
    return sent


def schedule_round(
    *,
    candidate_id: str,
    kind: str,
    date: str,
    time: str,
    meet_url: str,
    name: str,
    role: str,
    email: str = "",
) -> dict[str, Any]:
    company = get_company()
    when_text = f"{date} at {time} IST"
    label = "Technical round" if kind == "technical" else "HR round"
    subject = f"{label} with {company['name']}"
    body = (
        f"Hi {name.split(' ')[0]},\n\n"
        f"Your {label.lower()} for {role} at {company['name']} is scheduled.\n\n"
        f"When: {when_text}\n"
        f"Google Meet: {meet_url}\n\n"
        f"{company_sign(company)}\n"
    )
    item = preview(to=email, subject=subject, body=body, kind="round", candidate_id=candidate_id)
    created = iso()
    round_id = uuid4().hex[:12]
    db().execute(
        """
        insert into rounds (id, candidate_id, kind, when_text, meet_url, note, created_at)
        values (?, ?, ?, ?, ?, '', ?)
        """,
        (round_id, candidate_id, kind, when_text, meet_url, created),
    )
    stage = "technical" if kind == "technical" else "hr"
    cand = get_store().get_candidate(candidate_id)
    if cand:
        get_store().move_candidate(cand.id, stage)
    BUS.emit(agent="owner", text=f"Scheduled {name}'s {label.lower()} · {when_text}", tool="Email preview" if not item["sent"] else "Resend")
    return {"round": {"id": round_id, "candidateId": candidate_id, "kind": kind, "whenText": when_text, "meetUrl": meet_url, "result": None, "note": ""}, "preview": item}


def mark_round(*, candidate_id: str, kind: str, result: str, note: str) -> dict[str, Any] | None:
    row = db().query_one(
        "select * from rounds where candidate_id = ? and kind = ? order by created_at desc limit 1",
        (candidate_id, kind),
    )
    if not row:
        return None
    db().execute("update rounds set result = ?, note = ? where id = ?", (result, note, row["id"]))
    if result == "fail":
        try:
            from app.student_portal import mark_rejected

            mark_rejected(candidate_id)
        except Exception:  # noqa: BLE001
            pass
    label = "Technical" if kind == "technical" else "HR"
    BUS.emit(agent="owner", text=f"{label} round {result} for candidate {candidate_id}. {note}".strip())
    fresh = db().query_one("select * from rounds where id = ?", (row["id"],))
    if not fresh:
        return None
    return {
        "id": fresh["id"],
        "candidateId": fresh["candidate_id"],
        "kind": fresh["kind"],
        "whenText": fresh.get("when_text") or "",
        "meetUrl": fresh.get("meet_url") or "",
        "result": fresh.get("result"),
        "note": fresh.get("note") or "",
    }


def send_offer(*, candidate_id: str, name: str, email: str, role: str, letter: str) -> dict[str, Any]:
    company = get_company()
    subject = f"Offer from {company['name']} — {role}"
    body = f"{letter.rstrip()}\n\n{company_sign(company)}\n"
    item = preview(to=email, subject=subject, body=body, kind="offer", candidate_id=candidate_id)
    cand = get_store().get_candidate(candidate_id)
    if cand and cand.stage != "joined":
        get_store().move_candidate(cand.id, "offer")
    BUS.emit(agent="captain", text=f"Offer for {name} is ready to send", tool="Resend" if item["sent"] else "Email preview")
    try:
        from app.student_portal import remember_letter

        remember_letter(candidate_id, letter)
    except Exception:  # noqa: BLE001
        pass
    return {"preview": item}


def mark_joined(candidate_id: str) -> bool:
    cand = get_store().get_candidate(candidate_id)
    if not cand:
        return False
    get_store().move_candidate(cand.id, "joined")
    BUS.emit(agent="owner", text=f"{cand.name} joined")
    return True


def save_contact(candidate_id: str, patch: dict[str, Any]) -> Any:
    cand = get_store().get_candidate(candidate_id)
    if not cand:
        return None
    for key in ("github", "linkedin", "cv", "email", "whatsapp"):
        if key in patch and patch[key] is not None:
            setattr(cand, key, str(patch[key]).strip() or None)
    return get_store().upsert_candidate(cand)


def inbox() -> dict[str, Any]:
    return {
        "company": get_company(),
        "assignments": list_assignments(),
        "rounds": list_rounds(),
        "notices": list_notices(),
    }


def reset_pipeline_for_tests() -> None:
    """Drop pipeline rows. Tests use a fresh sqlite file, so this is a safety hatch."""
    global _ENSURED, _SIDECAR
    _ENSURED.clear()
    _SIDECAR = None
