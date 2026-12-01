"""Role registry: any field, not just accounts."""

from app.fixtures.roles import detect_location, detect_role, detect_seniority, detect_title, parse_salary
from app.llm import offline


def test_detects_ai_engineer():
    prompt = "I need an AI engineer in Bengaluru or remote. Must know Python, PyTorch and Hugging Face."
    tmpl = detect_role(prompt)
    assert tmpl.id == "ai_ml"
    assert detect_seniority(prompt) in {None, "mid", "junior", "senior"}
    assert "Bengaluru" in detect_location(prompt) or "Remote" in detect_location(prompt)
    title = detect_title(prompt, tmpl, detect_seniority(prompt))
    assert "AI" in title or "engineer" in title.lower()
    plan = offline.plan_hire(prompt)
    assert plan["role_family"] == "ai_ml"
    assert plan["title"] != "Accountant"
    assert "PyTorch" in plan["must_have"] or "Python" in plan["must_have"]
    assert plan["location"]
    questions = offline.screening_questions(plan["title"], plan["must_have"])
    assert len(questions) >= 3
    task = offline.format_work_test("", plan["title"])
    assert task["title"]
    assert task["steps"]
    assert "GST" not in task["title"]


def test_detects_ui_designer():
    prompt = "Need a mid-level UI/UX designer in Mumbai. Figma portfolio required."
    tmpl = detect_role(prompt)
    assert tmpl.id == "design"
    plan = offline.plan_hire(prompt)
    assert plan["role_family"] == "design"
    assert "Mumbai" in plan["location"]
    assert any("Figma" in s or "figma" in s.lower() for s in plan["must_have"])
    task = offline.format_work_test("", "UI Designer")
    body = (task.get("title") or "") + " " + (task.get("goal") or "") + " " + " ".join(task.get("steps") or [])
    assert task["steps"]
    assert "figma" in body.lower() or "design" in body.lower()


def test_detects_digital_marketer():
    prompt = "Looking for a digital marketing manager in Delhi. SEO and paid ads."
    tmpl = detect_role(prompt)
    assert tmpl.id == "marketing"
    plan = offline.plan_hire(prompt)
    assert plan["role_family"] == "marketing"
    assert "Delhi" in plan["location"]
    questions = offline.screening_questions(plan["title"], plan["must_have"])
    assert any("seo" in (q.get("q") or "").lower() or "campaign" in (q.get("q") or "").lower() or "ads" in (q.get("q") or "").lower() for q in questions)


def test_detects_accountant_still():
    prompt = "I need an accountant for my trading shop in Surat. Must know Tally and GST returns. Budget around 25k a month."
    tmpl = detect_role(prompt)
    assert tmpl.id == "accounts"
    plan = offline.plan_hire(prompt)
    assert plan["title"] == "Accountant"
    assert "Surat" in plan["location"]
    assert plan["salary"]
    task = offline.format_work_test("check tally + gst skills and bank reco", "Accountant")
    assert "GST" in task["title"] or "Tally" in task["title"] or "GST" in task["brief"]
    grade = offline.grade_submission("", "Accountant")
    assert grade["score"] == 86


def test_unknown_role_uses_generic_fallback():
    prompt = "Need a certified sommelier for our restaurant group in Pune, 8 years experience."
    tmpl = detect_role(prompt)
    assert tmpl.id == "generic"
    plan = offline.plan_hire(prompt)
    assert plan["role_family"] == "generic"
    assert plan["title"] != "Accountant"
    assert "Pune" in plan["location"]
    assert detect_seniority(prompt) == "senior"
    task = offline.format_work_test("", plan["title"])
    assert task["steps"]
    assert "GST" not in (task.get("title") or "") + (task.get("goal") or "")


def test_location_and_salary_helpers():
    assert "Remote" in detect_location("frontend developer, remote in India")
    assert "40" in parse_salary("budget 40k a month")
