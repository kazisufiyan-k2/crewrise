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
    assert applied.json()["status"] == "applied"
    board = client.get("/board").json()
    mine = next(c for c in board if c["id"] == applied.json()["candidateId"])
    assert "RiseCrew registered" in mine["badges"]
    assert mine["source"] == "RiseCrew"


def _docx(text: str) -> bytes:
    import io
    import zipfile

    xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
        "<w:body><w:p><w:r><w:rPr><w:b/></w:rPr>"
        f"<w:t>{text}</w:t></w:r></w:p></w:body></w:document>"
    )
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as zf:
        zf.writestr("[Content_Types].xml", "<Types></Types>")
        zf.writestr("word/document.xml", xml)
    return buf.getvalue()


def test_profile_fields_phone_and_cv_layout(client):
    import base64

    token = _auth(client, email="cv.student@example.com", name="CV Student")
    headers = {"Authorization": f"Bearer {token}"}
    bad = client.put("/student-portal/profile", json={"phone": "123"}, headers=headers)
    assert bad.status_code == 400
    bad_link = client.put(
        "/student-portal/profile",
        json={"projects": [{"name": "Demo", "github": "github.com/nope"}]},
        headers=headers,
    )
    assert bad_link.status_code == 400
    saved = client.put(
        "/student-portal/profile",
        json={
            "phone": "9876543210",
            "headline": "AI engineer who ships small models",
            "openToWork": True,
            "education": {"school": "NIT Surat", "degree": "BTech", "branch": "CSE", "year": "2026", "cgpa": "8.4"},
            "skills": ["Python"],
            "targets": ["AI engineer"],
        },
        headers=headers,
    )
    assert saved.status_code == 200, saved.text
    body = saved.json()
    assert body["phone"] == "+919876543210"
    assert body["education"]["school"] == "NIT Surat"
    assert any("college" in tip.lower() or "headline" in tip.lower() or "internship" in tip.lower() or "CV" in tip or "skill" in tip.lower() for tip in body["tips"])
    hidden = client.get(f"/student-portal/shared/{client.get('/auth/me', headers=headers).json()['id']}").json()
    assert hidden["whatsapp"] == ""
    raw = _docx("Python, Git")
    stored = client.post(
        "/student-portal/cv",
        json={"name": "me.docx", "kind": "docx", "text": "Python, Git", "fileBase64": base64.b64encode(raw).decode()},
        headers=headers,
    )
    assert stored.status_code == 200, stored.text
    polished = client.post("/student-portal/cv/polish", json={"skill": "Docker"}, headers=headers)
    assert polished.status_code == 200, polished.text
    assert "Docker" in polished.json()["cvText"]
    downloaded = client.get("/student-portal/cv", headers=headers).json()
    xml = base64.b64decode(downloaded["fileBase64"])
    assert b"Docker" in xml
    assert b"w:b" in xml
    me = client.get("/auth/me", headers=headers).json()["id"]
    client.post("/student-portal/apply", json={"jobId": client.get("/openings").json()[0]["id"]}, headers=headers)
    shown = client.get(f"/student-portal/shared/{me}").json()
    assert shown["whatsapp"] == "+919876543210"
    assert shown["education"]["school"] == "NIT Surat"


def test_hired_student_is_left_out_of_later_search(client):
    token = _auth(client, email="hired.student@example.com", name="Hired Student")
    headers = {"Authorization": f"Bearer {token}"}
    client.put(
        "/student-portal/profile",
        json={"openToWork": True, "targets": ["AI engineer"], "skills": ["Python"], "city": "Pune"},
        headers=headers,
    )
    me = client.get("/auth/me", headers=headers).json()["id"]
    job = next(j for j in client.get("/openings").json() if "AI" in j["title"])
    applied = client.post("/student-portal/apply", json={"jobId": job["id"]}, headers=headers).json()
    from app.student_portal import _sql, decide, matching_candidates

    _sql().execute("update applications set status = 'offer' where id = ?", (applied["id"],))
    active = matching_candidates("AI Engineer", ["Python"], "Pune", "other-role-1")
    mine = next(p for p in active if p.name == "Hired Student")
    assert "In process" in mine.badges
    decide(me, applied["id"], "accept")
    profile = client.get("/student-portal/profile", headers=headers).json()
    assert profile["openToWork"] is False
    assert profile["hiredRole"]
    later = matching_candidates("AI Engineer", ["Python"], "Pune", "other-role-2")
    assert all(p.name != "Hired Student" for p in later)
    client.put("/student-portal/profile", json={"openToWork": True}, headers=headers)
    back = matching_candidates("AI Engineer", ["Python"], "Pune", "other-role-3")
    assert any(p.name == "Hired Student" for p in back)


def test_demo_student_resets_on_login_and_can_withdraw(client):
    res = client.post("/auth/login", json={"email": "aarav.shah@example.com", "password": "demo1234"})
    assert res.status_code == 200, res.text
    headers = {"Authorization": f"Bearer {res.json()['token']}"}
    apps = client.get("/student-portal/applications", headers=headers).json()
    assert {a["status"] for a in apps} == {"technical", "test_sent", "applied"}
    profile = client.get("/student-portal/profile", headers=headers).json()
    assert profile["certifications"] and len(profile["experience"]) == 2
    assert 80 <= profile["strength"]["score"] < 100
    assert all("section" in item for item in profile["strength"]["items"])
    notes = client.get("/student-portal/notifications", headers=headers).json()
    assert len(notes) == 4 and all(n["href"].startswith("/student/applications/") for n in notes)

    pending = next(a for a in apps if a["status"] == "applied")
    out = client.post(f"/student-portal/applications/{pending['id']}/withdraw", headers=headers)
    assert out.status_code == 200 and out.json()["status"] == "withdrawn"

    # Next login puts the story back.
    again = client.post("/auth/login", json={"email": "aarav.shah@example.com", "password": "demo1234"}).json()
    apps = client.get("/student-portal/applications", headers={"Authorization": f"Bearer {again['token']}"}).json()
    assert "withdrawn" not in {a["status"] for a in apps}


def test_roles_carry_card_details_and_hide_untitled_runs(client):
    token = _auth(client, email="cards.student@example.com", name="Card Student")
    headers = {"Authorization": f"Bearer {token}"}
    client.put("/student-portal/profile", json={"targets": ["AI engineer"], "skills": ["Python"], "openToWork": True}, headers=headers)
    rows = client.get("/student-portal/roles", headers=headers).json()
    assert rows and all(r["title"].lower() != "new hire" for r in rows)
    ai = next(r for r in rows if r["title"] == "AI Engineer")
    assert ai["company"] and ai["skills"] and any(s["have"] for s in ai["skills"])
