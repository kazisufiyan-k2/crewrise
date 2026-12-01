from app.llm import offline
from app.llm.client import complete_json, llm_status, plan_hire


def test_llm_status_offline(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "")
    monkeypatch.setenv("GROQ_API_KEY", "")
    from app.config import get_settings

    get_settings.cache_clear()
    status = llm_status()
    assert status["primary"] == "offline"
    get_settings.cache_clear()


def test_plan_hire_accountant_is_deterministic():
    plan, source = plan_hire("Need an accountant in Surat who knows Tally and GST. Budget 25k a month.")
    assert source == "demo"
    assert plan["title"] == "Accountant"
    assert "Surat" in plan["location"]
    assert plan["must_have"]
    assert plan["plan"]


def test_complete_json_never_raises_without_keys():
    data, source = complete_json("hello", fallback={"ok": True})
    assert source == "demo"
    assert data == {"ok": True}


def test_offline_work_test_and_grade():
    task = offline.format_work_test("check tally + gst skills and bank reco", "Accountant")
    assert "GSTR" in task["title"] or "GST" in task["title"]
    grade = offline.grade_submission("")
    assert 0 <= grade["score"] <= 100
    assert grade["checks"]
