from fastapi import APIRouter, HTTPException

from app.db.store import get_store
from app.schemas import Candidate

router = APIRouter()


@router.get("/candidates/{cand_id}", response_model=Candidate | None)
def get_candidate(cand_id: str):
    cand = get_store().get_candidate(cand_id)
    if not cand:
        # Keep the frontend contract: null on missing, but 200 is nicer for the typed client
        # The client throws on non-OK, so return 404 with a message OR 200 null.
        # api.ts throws on !res.ok, so we return 200 with null via a JSON null.
        return None
    return cand
