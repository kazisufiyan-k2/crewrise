"""Student accounts, role wall, proof and apply. No live GitHub calls."""

def _auth(client, email="new.student@example.com", role="student", name="New Student"):
    res = client.post("/auth/signup", json={"email": email, "password": "password1", "name": name, "role": role})
    assert res.status_code == 200, res.text
    return res.json()["token"]


def test_student_cannot_open_hr_board(client):
    token = _auth(client)
    blocked = client.get("/board", headers={"Authorization": f"Bearer {token}"})
    assert blocked.status_code == 403
    assert client.get("/hiring/inbox", headers={"Authorization": f"Bearer {token}"}).status_code == 403
    assert client.get("/board").status_code == 200


def test_hr_cannot_edit_student_profile(client):
    student = _auth(client, email="owner.student@example.com")
    hr = _auth(client, email="hr.person@example.com", role="hr", name="HR Person")
    denied = client.put(
        "/student-portal/profile",
        json={"city": "Surat"},
        headers={"Authorization": f"Bearer {hr}"},
    )
    assert denied.status_code == 403
    ok = client.put(
        "/student-portal/profile",
        json={"city": "Surat", "github": "", "openToWork": True, "targets": ["AI engineer"], "skills": ["Python"]},
        headers={"Authorization": f"Bearer {student}"},
    )
    assert ok.status_code == 200
    assert ok.json()["city"] == "Surat"


def test_proof_does_not_invent_and_apply_shortlists(client, monkeypatch):
    token = _auth(client, email="proof.student@example.com", name="Proof Student")
    headers = {"Authorization": f"Bearer {token}"}
    empty = client.post("/student-portal/proof", headers=headers)
    assert empty.status_code == 200
    assert empty.json()["proof"]["ok"] is False
    assert "No GitHub" in empty.json()["proof"]["note"]

    monkeypatch.setattr(
        "app.student_portal.fetch_repos",
        lambda login: (
            200,
            [
                {"language": "Python", "pushed_at": "2026-11-29T10:00:00Z"},
                {"language": "Python", "pushed_at": "2026-11-20T10:00:00Z"},
                {"language": "Python", "pushed_at": "2026-11-01T10:00:00Z"},
            ],
        ),
    )
    client.put("/student-portal/profile", json={"github": "https://github.com/example-user"}, headers=headers)
    proved = client.post("/student-portal/proof", headers=headers).json()
    assert proved["proof"]["ok"] is True
    assert proved["proof"]["skills"][0]["name"] == "Python"
    assert "3 projects" in proved["proof"]["skills"][0]["evidence"]

    monkeypatch.setattr("app.student_portal.fetch_repos", lambda login: (200, []))
    private = client.post("/student-portal/proof", headers=headers).json()
    assert "Private" in private["proof"]["note"]

    client.put(
        "/student-portal/profile",
        json={"openToWork": True, "targets": ["AI engineer"], "skills": ["Python"]},
        headers=headers,
    )
    jobs = client.get("/openings").json()
    ai = next(j for j in jobs if "AI" in j["title"])
    applied = client.post("/student-portal/apply", json={"jobId": ai["id"]}, headers=headers)
    assert applied.status_code == 200, applied.text
    assert applied.json()["status"] == "shortlisted"
    board = client.get("/board").json()
    mine = next(c for c in board if c["id"] == applied.json()["candidateId"])
    assert "RiseCrew registered" in mine["badges"]
    assert mine["source"] == "RiseCrew"
