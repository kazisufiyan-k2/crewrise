import json

from app.agents.runner import start_hiring_run


def test_health(client):
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["ok"] is True
    assert body["persistence"] == "sqlite"
    assert body["llm"]["primary"] == "offline"
    assert body["integrations"]["crustdata"] == "demo"
    assert body["integrations"]["olostep"] == "demo"


def test_openings_seeded_and_create(client):
    res = client.get("/openings")
    assert res.status_code == 200
    openings = res.json()
    ids = {o["id"] for o in openings}
    assert {"acc-surat", "ai-blr", "fe-remote", "design-mum", "mkt-del"} <= ids
    # camelCase
    assert "candidates" in openings[0]
    created = client.post("/openings", json={"title": "Store Helper", "location": "Surat", "salary": "₹12k"}).json()
    assert created["title"] == "Store Helper"
    assert created["status"] == "draft"
    missing = client.post("/openings", json={"title": "  ", "location": "Surat"})
    assert missing.status_code == 400


def test_board_and_candidate_and_move(client):
    board = client.get("/board").json()
    assert len(board) >= 1
    first = board[0]
    assert "blindScore" in first
    profile = client.get(f"/candidates/{first['id']}").json()
    assert profile["id"] == first["id"]
    moved = client.post("/board/move", json={"candidateId": first["id"], "stage": "interview"})
    assert moved.status_code == 200
    assert client.get(f"/candidates/{first['id']}").json()["stage"] == "interview"


def test_work_test_format_and_grade(client):
    task = client.post(
        "/work-test/format",
        json={"raw": "check tally + gst skills. bank reco too. 2 hours max"},
    ).json()
    assert task["title"]
    assert task["steps"]
    sub = client.get("/work-test/submission").json()
    assert sub["candidateId"] == "ananya-rao"
    grade = client.post("/work-test/grade", json={"candidateId": "ananya-rao"}).json()
    assert 0 <= grade["score"] <= 100
    assert grade["checks"]


def test_office_and_student(client):
    office = client.get("/office").json()
    assert len(office["desks"]) == 4
    assert "evalSample" in office
    match = client.post(
        "/student/match",
        json={
            "resumeText": "Aarav Shah\nSKILLS\nTally Prime, Excel\nEXPERIENCE\nFiled GSTR-1 and did bank reconciliation.",
            "jobText": "Accountant. Must have: Tally Prime, GSTR-1, GSTR-3B, Bank reconciliation, Excel.",
        },
    ).json()
    assert match["match"] >= 0
    assert match["source"] == "demo"
    rewrite = client.post(
        "/student/rewrite",
        json={
            "resumeText": "Aarav Shah\nSKILLS\nTally Prime, Excel",
            "jobText": "Must have: Tally Prime, GSTR-3B, Excel",
            "confirmed": [{"skillId": "gstr3b", "proof": "I filed GSTR-3B last quarter with my senior"}],
        },
    ).json()
    assert "afterText" in rewrite
    assert rewrite["match"] >= 0


def test_full_hiring_flow_via_http(client):
    started = client.post("/runs", json={"prompt": "Need an accountant in Surat who knows Tally and GST."})
    assert started.status_code == 200
    run_id = started.json()["runId"]
    ws = client.get(f"/workspace/{run_id}").json()
    assert ws["openingId"] == run_id
    assert ws["graphStatus"] == "needs_approval"
    assert ws["chat"]
    assert ws["pendingApproval"]

    # First approval: start sourcing
    ok = client.post(f"/workspace/{run_id}/approval", json={"decision": "approve", "note": "Go ahead"})
    assert ok.status_code == 200
    ws = client.get(f"/workspace/{run_id}").json()
    assert ws["graphStatus"] == "needs_approval"
    assert ws["candidates"]
    assert ws["skills"]
    assert any(c.get("claims") for c in ws["candidates"])

    # Second approval: send work test
    ok = client.post(f"/workspace/{run_id}/approval", json={"decision": "approve", "note": "Send the test"})
    assert ok.status_code == 200
    ws = client.get(f"/workspace/{run_id}").json()
    assert ws["graphStatus"] == "done"

    runs = client.get("/runs/recent").json()
    assert any(r["id"] == run_id for r in runs)

    events = client.get(f"/events?job_id={run_id}").json()
    assert events
    agents = {e["agent"] for e in events}
    assert "captain" in agents and "scout" in agents and "proof" in agents


def test_sse_stream_hello(client):
    with client.stream("GET", "/events/stream") as res:
        assert res.status_code == 200
        # Read the hello event then stop
        line = next(res.iter_lines())
        # first payload should include event: hello or data
        collected = line
        if not collected:
            collected = next(res.iter_lines())
        assert "hello" in collected or "data:" in collected or collected.startswith(":")


def test_generic_agent_run(client):
    listed = client.get("/agents").json()
    names = {a["name"] for a in listed["agents"]}
    assert names >= {"captain", "scout", "proof", "rise"}
    cap = client.post("/agents/captain/run", json={"input": {"prompt": "Need an accountant in Surat"}}).json()
    assert cap["agent"] == "captain"
    assert cap["source"] == "demo"
    assert cap["result"]["plan"]["title"]


def test_start_run_rejects_empty_prompt(client):
    res = client.post("/runs", json={"prompt": "   "})
    assert res.status_code == 400


def test_ai_engineer_hiring_flow(client):
    started = client.post(
        "/runs",
        json={"prompt": "I need an AI engineer in Bengaluru or remote. Must know Python, PyTorch and Hugging Face."},
    )
    assert started.status_code == 200
    run_id = started.json()["runId"]
    ws = client.get(f"/workspace/{run_id}").json()
    assert ws["graphStatus"] == "needs_approval"
    plan_bits = " ".join(
        m.get("text") or "" for m in ws["chat"]
    ) + str(ws.get("pendingApproval") or "")
    assert "Accountant" not in (ws.get("pendingApproval") or {}).get("title", "x")
    # First approval: start sourcing
    ok = client.post(f"/workspace/{run_id}/approval", json={"decision": "approve", "note": "Go ahead"})
    assert ok.status_code == 200
    ws = client.get(f"/workspace/{run_id}").json()
    assert ws["candidates"]
    titles = " ".join(c.get("headline") or "" for c in ws["candidates"])
    assert "Tally" not in titles
    # Second approval
    ok = client.post(f"/workspace/{run_id}/approval", json={"decision": "approve"})
    assert ok.status_code == 200
    ws = client.get(f"/workspace/{run_id}").json()
    assert ws["graphStatus"] == "done"
