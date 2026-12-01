"""Close-the-loop hiring: submit, review, reminder, rounds. No network and no real email."""

from datetime import timedelta

import pytest

from app.llm.offline import review_project


def _block_resend(monkeypatch: pytest.MonkeyPatch) -> None:
    def boom(*_a, **_k):
        raise AssertionError("Resend must not be called without a key")

    monkeypatch.setattr("app.mailer.httpx.post", boom)


def test_offline_review_covers_gaps_and_ten_questions():
    data = review_project(
        task_title="Support RAG",
        rubric=["Evaluation of the questions", "Honest notes"],
        doc_text="Retrieval hit 4 of 5 sample questions. One miss was a poorly chunked table.",
        readme="",
        tree=["app.py"],
        files=[{"path": "app.py", "text": "def run():\n    pass  # TODO handle empty input\n"}],
        repo_error="The GitHub repository could not be read. Check that it is public.",
    )
    assert 0 <= data["score"] <= 100
    assert len(data["questions"]) == 10
    assert all(q.get("why") for q in data["questions"])
    assert data["missing"]
    assert any("TODO" in item or "test" in item.lower() or "GitHub" in item for item in data["issues"])


def test_send_submit_review_reminder_and_rounds(client, monkeypatch):
    _block_resend(monkeypatch)
    monkeypatch.setattr(
        "app.pipeline.fetch_repo",
        lambda url: {
            "readme": "# Support RAG\n\nRun the eval on 8 questions. pytest lives in tests/.",
            "tree": ["README.md", "app.py", "tests/test_rag.py"],
            "files": [{"path": "app.py", "text": "def retrieve(q):\n    return ['policy']\n"}],
            "error": "",
        },
    )

    sent = client.post(
        "/hiring/tests/send",
        json={
            "role": "AI Engineer",
            "jobId": "ai-blr",
            "hours": 48,
            "task": {
                "title": "Support RAG",
                "goal": "Answer sample questions with citations.",
                "steps": ["Read the notes", "Build a small retriever", "Write what failed"],
                "deliverable": "A public repo and a short write-up",
                "time": "2 days",
                "rubric": [{"item": "Evaluation of the questions", "weight": 40}],
            },
            "candidates": [{"id": "ananya-rao", "name": "Ananya Rao", "email": "ananya.rao@example.com"}],
        },
    )
    assert sent.status_code == 200, sent.text
    preview = sent.json()["previews"][0]
    assert preview["sent"] is False
    assert preview["kind"] == "test"
    assert "/submit/" in preview["body"]
    assert "Demo Co." in preview["body"] or "Demo owner" in preview["body"]
    token = preview["token"]
    assert client.get(f"/candidates/ananya-rao").json()["stage"] == "test-sent"

    public = client.get(f"/public/tests/{token}")
    assert public.status_code == 200
    assert public.json()["name"] == "Ananya Rao"
    assert "review" not in public.json()

    submitted = client.post(
        f"/public/tests/{token}/submit",
        json={
            "repoUrl": "https://github.com/example-ananya/support-rag",
            "docName": "notes.pdf",
            "docText": "Retrieval hit 4 of 5 questions. The miss was a badly chunked table. I would add a human review set.",
        },
    )
    assert submitted.status_code == 200
    assert submitted.json()["status"] == "submitted"
    assert client.get("/candidates/ananya-rao").json()["stage"] == "submitted"
    notices = client.get("/hiring/inbox").json()["notices"]
    assert any("submitted" in n["title"].lower() for n in notices)

    reviewed = client.post("/hiring/review", json={"token": token})
    assert reviewed.status_code == 200, reviewed.text
    body = reviewed.json()
    assert body["status"] == "reviewed"
    review = body["review"]
    assert len(review["questions"]) == 10
    assert review["right"]
    assert "score" in review
    assert client.get("/candidates/ananya-rao").json()["stage"] == "ai-reviewed"

    # 5 hours before the deadline the reminder runs once and does not email for real.
    deadline_raw = public.json()["deadlineAt"]
    from datetime import datetime

    deadline = datetime.fromisoformat(deadline_raw)
    from app.pipeline import run_due_reminders

    # Already submitted, so a tick must not remind.
    assert run_due_reminders(now=deadline - timedelta(hours=4)) == []

    # A second candidate still waiting does get one reminder, then none again.
    other = client.post(
        "/hiring/tests/send",
        json={
            "role": "AI Engineer",
            "task": {"title": "Support RAG", "goal": "Show the work", "steps": ["Do the task"], "deliverable": "Repo", "time": "2 days", "rubric": []},
            "candidates": [{"id": "kabir-sen", "name": "Kabir Sen", "email": "kabir.sen@example.com"}],
        },
    )
    assert other.status_code == 200
    other_deadline = datetime.fromisoformat(client.get(f"/public/tests/{other.json()['previews'][0]['token']}").json()["deadlineAt"])
    first = run_due_reminders(now=other_deadline - timedelta(hours=4))
    assert len(first) == 1
    assert first[0]["sent"] is False
    assert first[0]["kind"] == "reminder"
    assert "5 hours" in first[0]["body"] or "due" in first[0]["body"].lower()
    assert run_due_reminders(now=other_deadline - timedelta(hours=4)) == []
    flagged = client.get("/hiring/inbox").json()["assignments"]
    kabir = next(a for a in flagged if a["candidateId"] == "kabir-sen")
    assert kabir["reminderLabel"].startswith("Reminder sent")

    # Past the deadline with no submit: overdue, and no extra reminder.
    overdue_now = other_deadline + timedelta(minutes=5)
    assert run_due_reminders(now=overdue_now) == []

    scheduled = client.post(
        "/hiring/rounds",
        json={
            "candidateId": "ananya-rao",
            "kind": "technical",
            "date": "5 Dec 2026",
            "time": "4:00 PM",
            "meetUrl": "https://meet.google.com/abc-defg-hij",
            "name": "Ananya Rao",
            "role": "AI Engineer",
            "email": "ananya.rao@example.com",
        },
    )
    assert scheduled.status_code == 200, scheduled.text
    assert scheduled.json()["preview"]["sent"] is False
    assert "meet.google.com/abc-defg-hij" in scheduled.json()["preview"]["body"]
    assert client.get("/candidates/ananya-rao").json()["stage"] == "technical"

    passed = client.post(
        "/hiring/rounds/result",
        json={"candidateId": "ananya-rao", "kind": "technical", "result": "pass", "note": "Clear walkthrough of the retriever."},
    )
    assert passed.status_code == 200
    assert passed.json()["result"] == "pass"
    assert "retriever" in passed.json()["note"]

    hr = client.post(
        "/hiring/rounds",
        json={
            "candidateId": "ananya-rao",
            "kind": "hr",
            "date": "6 Dec 2026",
            "time": "11:00 AM",
            "meetUrl": "https://meet.google.com/hr-round-link",
            "name": "Ananya Rao",
            "role": "AI Engineer",
            "email": "ananya.rao@example.com",
        },
    )
    assert hr.status_code == 200
    assert client.get("/candidates/ananya-rao").json()["stage"] == "hr"
    hr_pass = client.post(
        "/hiring/rounds/result",
        json={"candidateId": "ananya-rao", "kind": "hr", "result": "pass", "note": "Communication is clear."},
    )
    assert hr_pass.status_code == 200

    company = client.put(
        "/company",
        json={"name": "Northwind", "logo": "https://example.com/logo.png", "address": "Surat", "hrName": "Zeel"},
    )
    assert company.status_code == 200
    assert company.json()["hrName"] == "Zeel"
    assert client.get("/company").json()["name"] == "Northwind"

    offer = client.post(
        "/hiring/offer/send",
        json={
            "candidateId": "ananya-rao",
            "name": "Ananya Rao",
            "email": "ananya.rao@example.com",
            "role": "AI Engineer",
            "letter": "Dear Ananya,\n\nWe offer you the AI Engineer role at Northwind.\n",
        },
    )
    assert offer.status_code == 200
    assert offer.json()["preview"]["sent"] is False
    assert "Northwind" in offer.json()["preview"]["body"]
    assert client.get("/candidates/ananya-rao").json()["stage"] == "offer"
    joined = client.post("/hiring/joined", json={"candidateId": "ananya-rao"})
    assert joined.status_code == 200
    assert client.get("/candidates/ananya-rao").json()["stage"] == "joined"


def test_missing_submit_link(client):
    assert client.get("/public/tests/missing").status_code == 404
    assert client.post("/hiring/rounds/result", json={"candidateId": "nope", "kind": "hr", "result": "fail", "note": ""}).status_code == 404
