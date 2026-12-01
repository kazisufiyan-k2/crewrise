from fastapi import APIRouter
from uuid import uuid4

from app.db.store import get_store, _load
from app.fixtures.demo import DEMO_SUBMISSION
from app.llm import client as llm
from app.schemas import FormatWorkTestRequest, GradeRequest, GradeResult, WorkTask, WorkTestScore
from app.timeutil import stamp

router = APIRouter()


@router.post("/work-test/format", response_model=WorkTask)
def format_test(body: FormatWorkTestRequest):
    task, source = llm.format_work_test(body.raw or "")
    store = get_store()
    store.upsert_work_test(
        {
            "id": f"wt-{uuid4().hex[:8]}",
            "raw": body.raw,
            "formatted": task,
        }
    )
    task = {**task, "source": source} if isinstance(task, dict) else task
    return WorkTask.model_validate(task)


@router.get("/work-test/submission")
def submission():
    store = get_store()
    row = store.latest_work_test()
    if row and _load(row.get("submission"), None):
        return _load(row["submission"])
    return DEMO_SUBMISSION


@router.post("/work-test/grade", response_model=GradeResult)
def grade(body: GradeRequest):
    store = get_store()
    row = store.latest_work_test(body.candidate_id) or store.latest_work_test()
    note = body.submission_text
    if not note and row:
        sub = _load(row.get("submission"), None)
        if isinstance(sub, dict):
            note = sub.get("note")
    if not note:
        note = DEMO_SUBMISSION.get("note")
    data, source = llm.grade_submission(note)
    store.upsert_work_test(
        {
            "id": (row or {}).get("id") or f"wt-{uuid4().hex[:8]}",
            "candidate_id": body.candidate_id,
            "raw": (row or {}).get("raw") or "",
            "formatted": _load((row or {}).get("formatted"), None),
            "submission": _load((row or {}).get("submission"), DEMO_SUBMISSION),
            "grade": data,
        }
    )
    cand = store.get_candidate(body.candidate_id)
    if cand:
        score = int(data.get("score") or 0)
        cand.work_test = WorkTestScore(score=score, status="passed" if score >= 75 else "review", submitted=stamp())
        if score >= 75 and "Test passed" not in cand.badges:
            cand.badges = [*cand.badges, "Test passed"]
        store.upsert_candidate(cand)
    data = {**data, "source": source}
    return GradeResult.model_validate(data)
