from app.integrations.crustdata import search_people
from app.integrations.olostep import scrape_url, search_web


def test_crustdata_demo_without_key():
    people, source, error = search_people(query="accountant Surat", title="Accountant", location="Surat", job_id="test-job", limit=4)
    assert source == "demo"
    assert people
    assert all(p.data_source == "demo" for p in people)
    assert all(p.job_id == "test-job" for p in people)


def test_olostep_demo_search_and_scrape():
    pages, source, error = search_web("Priya Desai Tally Prime", limit=2)
    assert source == "demo"
    assert pages
    assert pages[0]["source"] == "demo"
    page, source, error = scrape_url("https://example.com")
    assert source == "demo"
    assert page["url"] == "https://example.com"


def test_crustdata_maps_city_experience_and_contacts():
    from app.integrations.crustdata import _city, _years, _links, profile_to_candidate

    profile = {
        "basic_profile": {
            "name": "Shravan Shukla",
            "headline": "Software engineer",
            "location": {"full_location": "Surat, Gujarat, India", "city": "Surat"},
            "emails": ["shravan@example.com"],
        },
        "years_of_experience": 4,
        "websites": [{"url": "https://github.com/shravan-demo"}],
        "linkedin_url": "https://www.linkedin.com/in/shravan-demo",
        "phone": "+91 98765 43210",
        "crustdata_person_id": 99,
    }
    assert _city(profile) == "Surat"
    assert _years(profile) == "4 yrs"
    links = _links(profile)
    assert links["github"] == "https://github.com/shravan-demo"
    assert links["linkedin"] and "linkedin.com" in links["linkedin"]
    assert links["email"] == "shravan@example.com"
    assert links["whatsapp"]
    cand = profile_to_candidate(profile, "ai-blr", 80)
    assert cand.city == "Surat"
    assert cand.experience == "4 yrs"
    assert cand.github == "https://github.com/shravan-demo"
    assert cand.whatsapp


def test_crustdata_hides_missing_experience_and_city():
    from app.integrations.crustdata import _city, _years

    assert _city({"basic_profile": {}}) == ""
    assert _years({}) == ""
