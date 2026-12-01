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
