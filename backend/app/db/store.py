from __future__ import annotations

import json
import sqlite3
import threading
from pathlib import Path
from typing import Any

import httpx

from app.config import Settings, get_settings
from app.fixtures.demo import DEMO_CANDIDATES, DEMO_OPENINGS
from app.schemas import ActivityItem, Candidate, Opening
from app.timeutil import iso, relative

SQLITE_SCHEMA = """
create table if not exists jobs (
  id text primary key,
  title text not null,
  location text not null default '',
  type text not null default 'Full time · On site',
  salary text not null default 'Not set',
  status text not null default 'draft',
  tone text not null default 'scout',
  skills text not null default '[]',
  candidates_count integer not null default 0,
  verified_count integer not null default 0,
  request_text text not null default '',
  workspace text not null default '{}',
  graph_status text not null default 'idle',
  pending_approval text,
  created_at text not null,
  updated_at text not null
);
create table if not exists candidates (
  id text primary key,
  job_id text,
  name text not null,
  initials text not null default '',
  city text not null default '',
  headline text not null default '',
  experience text not null default '',
  match integer not null default 0,
  blind_score integer not null default 0,
  stage text not null default 'sourced',
  source text not null default 'Crustdata',
  badges text not null default '[]',
  skills text not null default '[]',
  why text not null default '[]',
  claims text not null default '[]',
  evidence text not null default '[]',
  work_test text,
  timeline text not null default '[]',
  hue integer not null default 262,
  data_source text not null default 'demo',
  payload text not null default '{}',
  created_at text not null,
  updated_at text not null
);
create table if not exists claims (
  id text primary key,
  candidate_id text,
  job_id text,
  claim text not null,
  evidence text not null default '',
  status text not null default 'unclear',
  evidence_url text,
  snippet text,
  source text not null default 'demo',
  created_at text not null
);
create table if not exists events (
  id text primary key,
  job_id text,
  agent text not null,
  text text not null,
  time text not null,
  tool text,
  source text,
  payload text not null default '{}',
  created_at text not null
);
create table if not exists work_tests (
  id text primary key,
  job_id text,
  candidate_id text,
  raw text not null default '',
  formatted text,
  submission text,
  grade text,
  created_at text not null
);
"""


def _json(value: Any) -> str:
    if value is None:
        return "null"
    if hasattr(value, "model_dump"):
        value = value.model_dump(by_alias=True, exclude_none=True)
    return json.dumps(value)


def _load(value: Any, default: Any = None):
    if value is None or value == "":
        return default
    if isinstance(value, (dict, list)):
        return value
    try:
        return json.loads(value)
    except (TypeError, json.JSONDecodeError):
        return default


def opening_from_row(row: dict[str, Any]) -> Opening:
    return Opening(
        id=row["id"],
        title=row["title"],
        location=row["location"],
        type=row.get("type") or "Full time · On site",
        salary=row.get("salary") or "Not set",
        status=row.get("status") or "draft",
        candidates=int(row.get("candidates_count") or 0),
        verified=int(row.get("verified_count") or 0),
        updated=relative(row.get("updated_at")),
        tone=row.get("tone") or "scout",
        skills=_load(row.get("skills"), []),
    )


def _contact_from_payload(raw: Any) -> dict[str, str | None]:
    payload = _load(raw, {}) or {}
    if not isinstance(payload, dict):
        payload = {}

    def clean(key: str) -> str | None:
        value = payload.get(key)
        if isinstance(value, str) and value.strip():
            return value.strip()
        return None

    return {
        "github": clean("github"),
        "linkedin": clean("linkedin"),
        "cv": clean("cv"),
        "email": clean("email"),
        "whatsapp": clean("whatsapp"),
    }


def candidate_from_row(row: dict[str, Any]) -> Candidate:
    return Candidate(
        id=row["id"],
        name=row["name"],
        initials=row.get("initials") or "",
        city=row.get("city") or "",
        headline=row.get("headline") or "",
        experience=row.get("experience") or "",
        match=int(row.get("match") or 0),
        blind_score=int(row.get("blind_score") or 0),
        stage=row.get("stage") or "sourced",
        source=row.get("source") or "Crustdata",
        badges=_load(row.get("badges"), []),
        skills=_load(row.get("skills"), []),
        why=_load(row.get("why"), []),
        claims=_load(row.get("claims"), []),
        evidence=_load(row.get("evidence"), []),
        work_test=_load(row.get("work_test"), None),
        timeline=_load(row.get("timeline"), []),
        hue=int(row.get("hue") or 262),
        job_id=row.get("job_id"),
        data_source=row.get("data_source") or "demo",
        **_contact_from_payload(row.get("payload")),
    )


def event_from_row(row: dict[str, Any]) -> ActivityItem:
    return ActivityItem(
        id=row["id"],
        agent=row["agent"],
        text=row["text"],
        time=row.get("time") or "",
        tool=row.get("tool"),
        job_id=row.get("job_id"),
        source=row.get("source"),
    )


def candidate_to_row(c: Candidate) -> dict[str, Any]:
    data = c.model_dump(by_alias=False)
    return {
        "id": c.id,
        "job_id": c.job_id,
        "name": c.name,
        "initials": c.initials,
        "city": c.city,
        "headline": c.headline,
        "experience": c.experience,
        "match": c.match,
        "blind_score": c.blind_score,
        "stage": c.stage,
        "source": c.source,
        "badges": data["badges"],
        "skills": data["skills"],
        "why": data["why"],
        "claims": data["claims"],
        "evidence": data["evidence"],
        "work_test": data.get("work_test"),
        "timeline": data["timeline"],
        "hue": c.hue,
        "data_source": c.data_source or "demo",
        "payload": {
            "github": c.github,
            "linkedin": c.linkedin,
            "cv": c.cv,
            "email": c.email,
            "whatsapp": c.whatsapp,
        },
    }


class SqliteBackend:
    def __init__(self, path: Path):
        self.path = path
        path.parent.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()
        self.conn = sqlite3.connect(str(path), check_same_thread=False)
        self.conn.row_factory = sqlite3.Row
        self.conn.execute("pragma journal_mode=WAL")
        self.conn.execute("pragma foreign_keys=ON")

    def init(self) -> None:
        with self._lock:
            self.conn.executescript(SQLITE_SCHEMA)
            self.conn.commit()

    def execute(self, sql: str, params: tuple = ()) -> None:
        with self._lock:
            self.conn.execute(sql, params)
            self.conn.commit()

    def query(self, sql: str, params: tuple = ()) -> list[dict[str, Any]]:
        with self._lock:
            cur = self.conn.execute(sql, params)
            rows = cur.fetchall()
        return [dict(r) for r in rows]

    def query_one(self, sql: str, params: tuple = ()) -> dict[str, Any] | None:
        rows = self.query(sql, params)
        return rows[0] if rows else None


class SupabaseBackend:
    """PostgREST client. Same method names as the store uses on SQLite."""

    def __init__(self, url: str, key: str):
        self.base = url.rstrip("/") + "/rest/v1"
        self.headers = {
            "apikey": key,
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
            "Prefer": "return=representation",
        }

    def init(self) -> None:
        # Schema is applied in the Supabase SQL editor. Ping jobs to fail early.
        try:
            httpx.get(f"{self.base}/jobs", headers=self.headers, params={"select": "id", "limit": "1"}, timeout=8.0).raise_for_status()
        except Exception as exc:  # noqa: BLE001
            raise RuntimeError(
                "Supabase is configured but /rest/v1/jobs is not reachable. "
                "Run backend/supabase/schema.sql in the SQL editor, or unset SUPABASE_URL to use SQLite."
            ) from exc

    def _get(self, table: str, params: dict[str, str]) -> list[dict[str, Any]]:
        r = httpx.get(f"{self.base}/{table}", headers=self.headers, params=params, timeout=15.0)
        r.raise_for_status()
        data = r.json()
        return data if isinstance(data, list) else []

    def _write(self, method: str, table: str, json_body: Any, params: dict[str, str] | None = None) -> list[dict[str, Any]]:
        r = httpx.request(
            method,
            f"{self.base}/{table}",
            headers=self.headers,
            params=params,
            json=json_body,
            timeout=15.0,
        )
        r.raise_for_status()
        if not r.content:
            return []
        data = r.json()
        return data if isinstance(data, list) else [data]


class Store:
    def __init__(self, settings: Settings | None = None):
        self.settings = settings or get_settings()
        self.kind = "supabase" if self.settings.supabase_configured else "sqlite"
        if self.kind == "supabase":
            self.sb = SupabaseBackend(self.settings.supabase_url, self.settings.supabase_service_key)
            self.sb.init()
            self.sql: SqliteBackend | None = None
        else:
            self.sb = None
            self.sql = SqliteBackend(self.settings.sqlite_file)
            self.sql.init()
        self.seed_if_empty()

    # ----- jobs -----

    def list_jobs(self) -> list[dict[str, Any]]:
        if self.sql:
            return self.sql.query("select * from jobs order by updated_at desc")
        return self.sb._get("jobs", {"select": "*", "order": "updated_at.desc"})

    def get_job(self, job_id: str) -> dict[str, Any] | None:
        if self.sql:
            return self.sql.query_one("select * from jobs where id = ?", (job_id,))
        rows = self.sb._get("jobs", {"select": "*", "id": f"eq.{job_id}"})
        return rows[0] if rows else None

    def upsert_job(self, row: dict[str, Any]) -> dict[str, Any]:
        now = iso()
        row = {**row, "updated_at": now, "created_at": row.get("created_at") or now}
        if self.sql:
            existing = self.get_job(row["id"])
            payload = {**row}
            for key in ("skills", "workspace", "pending_approval"):
                if key in payload and not isinstance(payload[key], str):
                    payload[key] = _json(payload[key])
            if existing:
                sets = ", ".join(f"{k} = ?" for k in payload if k != "id")
                values = tuple(payload[k] for k in payload if k != "id") + (row["id"],)
                self.sql.execute(f"update jobs set {sets} where id = ?", values)
            else:
                cols = ", ".join(payload)
                qs = ", ".join("?" for _ in payload)
                self.sql.execute(f"insert into jobs ({cols}) values ({qs})", tuple(payload.values()))
            return self.get_job(row["id"]) or row
        body = {**row}
        for key in ("skills", "workspace", "pending_approval"):
            if key in body and isinstance(body[key], str):
                body[key] = _load(body[key], {} if key != "skills" else [])
        rows = self.sb._write("POST", "jobs", body, {"on_conflict": "id"})
        # Prefer header already has return=representation; also need upsert
        if not rows:
            rows = self.sb._write(
                "POST",
                "jobs",
                body,
                {"on_conflict": "id"},
            )
        return rows[0] if rows else body

    def update_job(self, job_id: str, patch: dict[str, Any]) -> dict[str, Any] | None:
        patch = {**patch, "updated_at": iso()}
        if self.sql:
            encoded = {}
            for k, v in patch.items():
                if k in {"skills", "workspace", "pending_approval"} and not isinstance(v, str):
                    encoded[k] = _json(v)
                else:
                    encoded[k] = v
            sets = ", ".join(f"{k} = ?" for k in encoded)
            self.sql.execute(f"update jobs set {sets} where id = ?", tuple(encoded.values()) + (job_id,))
            return self.get_job(job_id)
        body = {**patch}
        for key in ("skills", "workspace", "pending_approval"):
            if key in body and isinstance(body[key], str):
                body[key] = _load(body[key], {} if key != "skills" else [])
        rows = self.sb._write("PATCH", "jobs", body, {"id": f"eq.{job_id}"})
        return rows[0] if rows else self.get_job(job_id)

    def refresh_job_counts(self, job_id: str) -> None:
        cands = self.list_candidates(job_id)
        verified = sum(
            1
            for c in cands
            if c.stage in {"verified", "ai-reviewed", "interview", "technical", "hr", "offer", "joined"}
        )
        self.update_job(job_id, {"candidates_count": len(cands), "verified_count": verified})

    # ----- candidates -----

    def list_candidates(self, job_id: str | None = None) -> list[Candidate]:
        if self.sql:
            if job_id:
                rows = self.sql.query("select * from candidates where job_id = ? order by match desc", (job_id,))
            else:
                rows = self.sql.query("select * from candidates order by match desc")
        else:
            params = {"select": "*", "order": "match.desc"}
            if job_id:
                params["job_id"] = f"eq.{job_id}"
            rows = self.sb._get("candidates", params)
        return [candidate_from_row(r) for r in rows]

    def get_candidate(self, cand_id: str) -> Candidate | None:
        if self.sql:
            row = self.sql.query_one("select * from candidates where id = ?", (cand_id,))
        else:
            rows = self.sb._get("candidates", {"select": "*", "id": f"eq.{cand_id}"})
            row = rows[0] if rows else None
        return candidate_from_row(row) if row else None

    def upsert_candidate(self, c: Candidate) -> Candidate:
        now = iso()
        row = candidate_to_row(c)
        row["created_at"] = now
        row["updated_at"] = now
        if self.sql:
            existing = self.sql.query_one("select created_at from candidates where id = ?", (c.id,))
            encoded = {k: (_json(v) if k in {"badges", "skills", "why", "claims", "evidence", "work_test", "timeline", "payload"} else v) for k, v in row.items()}
            if existing:
                encoded["created_at"] = existing["created_at"]
                sets = ", ".join(f"{k} = ?" for k in encoded if k != "id")
                self.sql.execute(f"update candidates set {sets} where id = ?", tuple(encoded[k] for k in encoded if k != "id") + (c.id,))
            else:
                cols = ", ".join(encoded)
                qs = ", ".join("?" for _ in encoded)
                self.sql.execute(f"insert into candidates ({cols}) values ({qs})", tuple(encoded.values()))
        else:
            self.sb._write(
                "POST",
                "candidates",
                {**row, **{k: v for k, v in row.items()}},
                {"on_conflict": "id"},
            )
        if c.job_id:
            self.refresh_job_counts(c.job_id)
        return self.get_candidate(c.id) or c

    def move_candidate(self, cand_id: str, stage: str) -> Candidate | None:
        c = self.get_candidate(cand_id)
        if not c:
            return None
        c.stage = stage  # type: ignore[assignment]
        saved = self.upsert_candidate(c)
        try:
            from app.student_portal import on_stage_change

            on_stage_change(cand_id, stage)
        except Exception:  # noqa: BLE001
            pass
        return saved

    # ----- claims -----

    def insert_claim(self, row: dict[str, Any]) -> None:
        row = {**row, "created_at": row.get("created_at") or iso()}
        if self.sql:
            cols = ", ".join(row)
            qs = ", ".join("?" for _ in row)
            self.sql.execute(f"insert or replace into claims ({cols}) values ({qs})", tuple(row.values()))
        else:
            self.sb._write("POST", "claims", row, {"on_conflict": "id"})

    def list_claims(self, candidate_id: str | None = None, job_id: str | None = None) -> list[dict[str, Any]]:
        if self.sql:
            if candidate_id:
                return self.sql.query("select * from claims where candidate_id = ?", (candidate_id,))
            if job_id:
                return self.sql.query("select * from claims where job_id = ?", (job_id,))
            return self.sql.query("select * from claims")
        params = {"select": "*"}
        if candidate_id:
            params["candidate_id"] = f"eq.{candidate_id}"
        if job_id:
            params["job_id"] = f"eq.{job_id}"
        return self.sb._get("claims", params)

    # ----- events -----

    def insert_event(self, item: ActivityItem | dict[str, Any]) -> ActivityItem:
        if isinstance(item, ActivityItem):
            ev = item
        else:
            ev = ActivityItem.model_validate(item)
        row = {
            "id": ev.id,
            "job_id": ev.job_id,
            "agent": ev.agent,
            "text": ev.text,
            "time": ev.time,
            "tool": ev.tool,
            "source": ev.source,
            "payload": {},
            "created_at": iso(),
        }
        if self.sql:
            encoded = {**row, "payload": _json(row["payload"])}
            cols = ", ".join(encoded)
            qs = ", ".join("?" for _ in encoded)
            self.sql.execute(f"insert or replace into events ({cols}) values ({qs})", tuple(encoded.values()))
        else:
            self.sb._write("POST", "events", row)
        return ev

    def list_events(self, job_id: str | None = None, limit: int = 80) -> list[ActivityItem]:
        if self.sql:
            if job_id:
                rows = self.sql.query(
                    "select * from events where job_id = ? order by created_at desc limit ?",
                    (job_id, limit),
                )
            else:
                rows = self.sql.query("select * from events order by created_at desc limit ?", (limit,))
        else:
            params = {"select": "*", "order": "created_at.desc", "limit": str(limit)}
            if job_id:
                params["job_id"] = f"eq.{job_id}"
            rows = self.sb._get("events", params)
        return [event_from_row(r) for r in rows]

    # ----- work tests -----

    def upsert_work_test(self, row: dict[str, Any]) -> dict[str, Any]:
        row = {**row, "created_at": row.get("created_at") or iso()}
        if self.sql:
            encoded = {
                k: (_json(v) if k in {"formatted", "submission", "grade"} and not isinstance(v, str) else v)
                for k, v in row.items()
            }
            existing = self.sql.query_one("select id from work_tests where id = ?", (row["id"],))
            if existing:
                sets = ", ".join(f"{k} = ?" for k in encoded if k != "id")
                self.sql.execute(f"update work_tests set {sets} where id = ?", tuple(encoded[k] for k in encoded if k != "id") + (row["id"],))
            else:
                cols = ", ".join(encoded)
                qs = ", ".join("?" for _ in encoded)
                self.sql.execute(f"insert into work_tests ({cols}) values ({qs})", tuple(encoded.values()))
            found = self.sql.query_one("select * from work_tests where id = ?", (row["id"],))
            return found or row
        return (self.sb._write("POST", "work_tests", row, {"on_conflict": "id"}) or [row])[0]

    def latest_work_test(self, candidate_id: str | None = None) -> dict[str, Any] | None:
        if self.sql:
            if candidate_id:
                return self.sql.query_one(
                    "select * from work_tests where candidate_id = ? order by created_at desc limit 1",
                    (candidate_id,),
                )
            return self.sql.query_one("select * from work_tests order by created_at desc limit 1")
        params = {"select": "*", "order": "created_at.desc", "limit": "1"}
        if candidate_id:
            params["candidate_id"] = f"eq.{candidate_id}"
        rows = self.sb._get("work_tests", params)
        return rows[0] if rows else None

    # ----- seed -----

    def seed_if_empty(self) -> None:
        jobs = self.list_jobs()
        if jobs:
            return
        now = iso()
        for opening in DEMO_OPENINGS:
            self.upsert_job(
                {
                    "id": opening.id,
                    "title": opening.title,
                    "location": opening.location,
                    "type": opening.type,
                    "salary": opening.salary,
                    "status": opening.status,
                    "tone": opening.tone,
                    "skills": opening.skills,
                    "candidates_count": opening.candidates,
                    "verified_count": opening.verified,
                    "request_text": {
                        "ai-blr": "I need an AI engineer in Bengaluru or remote. Must know Python, PyTorch and Hugging Face.",
                        "fe-remote": "I need a frontend developer, remote in India. React, TypeScript and Next.js.",
                        "design-mum": "I need a UI/UX designer in Mumbai. Figma and a public portfolio are must-haves.",
                        "mkt-del": "I need a digital marketer in Delhi. Campaign planning, SEO and paid ads.",
                        "acc-surat": "I need an accountant for my trading shop in Surat. Must know Tally and GST returns. Budget around ₹25k a month.",
                    }.get(opening.id, ""),
                    "workspace": {},
                    "graph_status": "done" if opening.status == "active" else "idle",
                    "pending_approval": None,
                    "created_at": now,
                }
            )
        for c in DEMO_CANDIDATES:
            self.upsert_candidate(c)

    def list_openings(self) -> list[Opening]:
        return [opening_from_row(j) for j in self.list_jobs()]


_STORE: Store | None = None
_STORE_LOCK = threading.Lock()


def get_store() -> Store:
    global _STORE
    if _STORE is None:
        with _STORE_LOCK:
            if _STORE is None:
                _STORE = Store()
    return _STORE


def reset_store(settings: Settings | None = None) -> Store:
    global _STORE
    with _STORE_LOCK:
        _STORE = Store(settings)
        return _STORE
