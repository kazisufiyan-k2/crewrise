from fastapi import APIRouter

from app.config import get_settings
from app.llm.client import llm_status

router = APIRouter()


@router.get("/health")
def health():
    s = get_settings()
    return {
        "ok": True,
        "service": "risecrew-api",
        "persistence": "supabase" if s.supabase_configured else "sqlite",
        "llm": llm_status(),
        "integrations": {
            "crustdata": "live" if s.crustdata_api_key else "demo",
            "olostep": "live" if s.olostep_api_key else "demo",
        },
    }
