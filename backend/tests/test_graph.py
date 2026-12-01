from app.agents.runner import resume_hiring_run, start_hiring_run
from app.db.store import get_store


def test_hiring_flow_pauses_for_plan_then_completes(client):
    # client fixture sets up isolated store + graph
    run_id = start_hiring_run("Need an accountant in Surat who knows Tally and GST. Budget around 25k a month.")
    job = get_store().get_job(run_id)
    assert job is not None
    assert job["graph_status"] == "needs_approval"
    assert job["pending_approval"]

    resume_hiring_run(run_id, "approve", "Looks good, go ahead")
    job = get_store().get_job(run_id)
    # After first approval the crew sources + verifies, then pauses again for the work test
    assert job["graph_status"] == "needs_approval"
    cands = get_store().list_candidates(run_id)
    assert len(cands) >= 3
    assert any(c.claims for c in cands)
    events = get_store().list_events(run_id)
    assert any(e.agent == "scout" for e in events)
    assert any(e.agent == "proof" for e in events)
    tools = {e.tool for e in events if e.tool}
    assert "Crustdata" in tools
    assert "Olostep" in tools

    resume_hiring_run(run_id, "approve", "Send the GST work test")
    job = get_store().get_job(run_id)
    assert job["graph_status"] == "done"
    assert not job["pending_approval"] or job["pending_approval"] in ("null", "None")


def test_reject_stops_before_sourcing(client):
    run_id = start_hiring_run("Need an accountant in Surat.")
    resume_hiring_run(run_id, "reject", "Not this month")
    job = get_store().get_job(run_id)
    assert job["graph_status"] == "rejected"
    assert get_store().list_candidates(run_id) == []
