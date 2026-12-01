from fastapi import APIRouter, HTTPException

from app.db.store import get_store
from app.events import BUS
from app.schemas import Candidate, MoveRequest, OkResponse

router = APIRouter()


@router.get("/board", response_model=list[Candidate])
def board():
    return get_store().list_candidates()


@router.post("/board/move", response_model=OkResponse)
def move(body: MoveRequest):
    store = get_store()
    cand = store.move_candidate(body.candidate_id, body.stage)
    if not cand:
        raise HTTPException(404, f"Unknown candidate {body.candidate_id}")
    BUS.emit(
        agent="owner",
        text=f"Moved {cand.name} to {body.stage}",
        job_id=cand.job_id,
    )
    return OkResponse()
