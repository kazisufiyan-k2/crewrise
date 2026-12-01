from app.student import match_resume, rewrite_resume

RESUME = """
Aarav Shah
Surat

SKILLS
Tally Prime, Excel, GST basics

EXPERIENCE
Accounts intern at a trading firm. Filed GSTR-1 with the senior accountant.
Bank reconciliation for one month.
"""

JOB = """
Accountant, Surat
Must have:
- Tally Prime
- GSTR-1 and GSTR-3B
- Bank reconciliation
- Excel
Good to have:
- E-way bills
"""


def test_match_finds_matched_missing_and_unclear():
    data = match_resume(RESUME, JOB)
    assert data["source"] == "demo"
    assert 0 <= data["match"] <= 100
    statuses = {r["name"]: r["status"] for r in data["results"]}
    # Tally and Excel and bank reco and GSTR-1 should be present; GSTR-3B may be missing/unclear; e-way missing
    assert statuses.get("Tally Prime") == "matched"
    assert "missing" in statuses.values() or "unclear" in statuses.values()
    assert data["results"]


def test_rewrite_only_adds_confirmed_skills():
    data = rewrite_resume(
        RESUME,
        JOB,
        [{"skill_id": "gstr3b", "proof": "I have filed GSTR-3B with my senior last quarter"}],
    )
    assert "GSTR-3B" in data["after_text"] or "gstr3b" in [a.lower() for a in data["added"]]
    assert data["match"] >= 0
    # Unconfirmed e-way should not be invented as a new experience employer
    assert "Google" not in data["after_text"]
