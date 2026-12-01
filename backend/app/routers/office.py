from fastapi import APIRouter

from app.schemas import OfficeResponse
from app.services import eval_sample, office_desks

router = APIRouter()


@router.get("/office", response_model=OfficeResponse)
def office():
    return OfficeResponse(desks=office_desks(), eval_sample=eval_sample())
