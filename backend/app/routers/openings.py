from fastapi import APIRouter, HTTPException

from app.db.store import get_store, opening_from_row
from app.schemas import Opening, OpeningCreate
from app.timeutil import iso
from uuid import uuid4

router = APIRouter()


@router.get("/openings", response_model=list[Opening])
def list_openings():
    return get_store().list_openings()


@router.post("/openings", response_model=Opening)
def create_opening(body: OpeningCreate):
    if not (body.title or "").strip():
        raise HTTPException(400, "Please add a role title.")
    if not (body.location or "").strip():
        raise HTTPException(400, "Please add a location, or write Remote.")
    store = get_store()
    job_id = f"job-{uuid4().hex[:8]}"
    row = store.upsert_job(
        {
            "id": job_id,
            "title": body.title,
            "location": body.location,
            "type": "Full time · On site",
            "salary": body.salary or "Not set",
            "status": "draft",
            "tone": "scout",
            "skills": [],
            "candidates_count": 0,
            "verified_count": 0,
            "request_text": "",
            "workspace": {},
            "graph_status": "idle",
            "pending_approval": None,
            "created_at": iso(),
        }
    )
    return opening_from_row(row)
