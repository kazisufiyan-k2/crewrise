from __future__ import annotations

from app.fixtures.roles import detect_role
from app.schemas import Candidate, Claim, Evidence, Opening, Reason, TimelineItem, WorkTestScore

def _tl(name: str, source: str, n: int = 5) -> list[TimelineItem]:
    items = [
        TimelineItem(agent="scout", text=f"Found {name} via Crustdata and matched the skills checklist", time="Today, 10:02"),
        TimelineItem(agent="scout", text="Sent screening questions", time="Today, 10:06"),
        TimelineItem(agent="proof", text=f"Checked public work with Olostep ({source})", time="Today, 10:21"),
        TimelineItem(agent="proof", text="Graded the work test", time="Today, 11:40"),
        TimelineItem(agent="owner", text="Approved the move to Verified", time="Today, 11:52"),
    ]
    return items[:n]


def _ev(url: str, title: str, facts: list[str]) -> Evidence:
    return Evidence(url=url, title=title, facts=facts, checked="Today, 10:21", source="demo")


def _c(
    *,
    id: str,
    name: str,
    city: str,
    headline: str,
    experience: str,
    match: int,
    blind: int,
    stage: str,
    source: str = "Crustdata",
    badges: list[str],
    skills: list[str],
    why: list[Reason],
    claims: list[Claim],
    evidence: list[Evidence],
    work=None,
    timeline: int | list[TimelineItem] = 2,
    hue: int,
    job_id: str,
    ev_source: str = "GitHub",
) -> Candidate:
    parts = name.split()
    initials = (parts[0][0] + parts[-1][0]).upper() if parts else "?"
    tl = timeline if isinstance(timeline, list) else _tl(parts[0], ev_source, timeline)
    github = next((e.url for e in evidence if "github.com" in e.url), None)
    linkedin = next((e.url for e in evidence if "linkedin.com" in e.url), None)
    cv = next((e.url for e in evidence if e.url not in {github, linkedin}), None)
    email = None
    if github or linkedin:
        email = f"{id.replace('-', '.')}@example.com"
    return Candidate(
        id=id,
        name=name,
        initials=initials,
        city=city,
        headline=headline,
        experience=experience,
        match=match,
        blind_score=blind,
        stage=stage,  # type: ignore[arg-type]
        source=source,  # type: ignore[arg-type]
        badges=badges,
        skills=skills,
        why=why,
        claims=claims,
        evidence=evidence,
        work_test=work,
        timeline=tl,
        hue=hue,
        job_id=job_id,
        data_source="demo",
        github=github,
        linkedin=linkedin,
        cv=cv,
        email=email,
    )


DEMO_OPENINGS: list[Opening] = [
    Opening(id="ai-blr", title="AI Engineer", location="Bengaluru / Remote", type="Full time · Remote or hybrid",
            salary="₹12L to ₹24L / year", status="active", candidates=4, verified=1, updated="Updated 8 min ago",
            tone="scout", skills=["Python", "PyTorch", "RAG", "GitHub"]),
    Opening(id="fe-remote", title="Frontend Developer", location="Remote, India", type="Full time · Remote",
            salary="₹8L to ₹18L / year", status="active", candidates=3, verified=1, updated="Updated 40 min ago",
            tone="rise", skills=["React", "TypeScript", "Next.js", "CSS"]),
    Opening(id="design-mum", title="UI/UX Designer", location="Mumbai, Maharashtra", type="Full time · Hybrid",
            salary="₹7L to ₹16L / year", status="active", candidates=3, verified=1, updated="Updated 2 h ago",
            tone="proof", skills=["Figma", "User flows", "Design systems"]),
    Opening(id="mkt-del", title="Digital Marketer", location="Delhi, India", type="Full time · Hybrid",
            salary="₹6L to ₹14L / year", status="active", candidates=3, verified=1, updated="Updated yesterday",
            tone="captain", skills=["Campaign planning", "SEO", "Paid ads", "Analytics"]),
    Opening(id="acc-surat", title="Accountant", location="Surat, Gujarat", type="Full time · On site",
            salary="₹22k to ₹30k / month", status="active", candidates=4, verified=2, updated="Updated 3 h ago",
            tone="scout", skills=["Tally Prime", "GST returns", "Bank reconciliation", "Excel"]),
]


def _ai() -> list[Candidate]:
    j = "ai-blr"
    return [
        _c(id="ananya-rao", name="Ananya Rao", city="Bengaluru", headline="AI Engineer · RAG and open-source LLMs",
           experience="4 yrs", match=93, blind=90, stage="verified", badges=["Claim verified", "Test passed"],
           skills=["Python", "PyTorch", "Hugging Face", "LangChain", "RAG"],
           why=[Reason(kind="plus", text="Public GitHub repos match the RAG and evaluation work in the brief"),
                Reason(kind="plus", text="Hugging Face models and a clear README"),
                Reason(kind="minus", text="CUDA claim is only weakly documented")],
           claims=[Claim(claim="Shipped 4 LLM apps on GitHub", evidence="Four public repos with READMEs and recent commits.", status="verified", source="demo", url="https://github.com/example-ananya"),
                   Claim(claim="Fine-tuned Llama 3 on support tickets", evidence="A Hugging Face model card describes the fine-tune. Dataset size is not public.", status="unclear", source="demo", url="https://huggingface.co/example-ananya"),
                   Claim(claim="Kaggle notebooks on classification", evidence="Public notebooks with scores and commentary.", status="verified", source="demo", url="https://www.kaggle.com/example-ananya"),
                   Claim(claim="Staff engineer at a frontier lab", evidence="No public record of this title. Treat as unverified.", status="false", source="demo")],
           evidence=[_ev("https://github.com/example-ananya", "GitHub profile (sample)", ["4 LLM app repos", "Evaluation scripts in /eval", "Last commit 3 weeks ago"]),
                     _ev("https://huggingface.co/example-ananya", "Hugging Face (sample)", ["One fine-tuned model card", "Intended-use section is clear"])],
           work=WorkTestScore(score=88, status="passed", submitted="Today, 11:10"), timeline=5, hue=262, job_id=j, ev_source="GitHub, Hugging Face"),
        _c(id="kabir-sen", name="Kabir Sen", city="Remote", headline="ML Engineer · ranking and retrieval",
           experience="3 yrs", match=86, blind=84, stage="worktest", badges=["Test pending"],
           skills=["Python", "PyTorch", "SQL", "Retrieval"],
           why=[Reason(kind="plus", text="Solid retrieval write-ups on GitHub"),
                Reason(kind="info", text="Work test sent, waiting for the repo")],
           claims=[Claim(claim="Built a production retriever", evidence="A public design note describes the system. Code is only a subset.", status="unclear", source="demo"),
                   Claim(claim="Python and PyTorch day to day", evidence="Repos and notebooks use both.", status="verified", source="demo", url="https://github.com/example-kabir")],
           evidence=[_ev("https://github.com/example-kabir", "GitHub (sample)", ["Retriever prototype", "Benchmarks folder"])],
           work=WorkTestScore(score=0, status="pending", submitted="Not yet"), timeline=3, hue=24, job_id=j, ev_source="GitHub"),
        _c(id="leela-nair", name="Leela Nair", city="Hyderabad", headline="Applied scientist · NLP",
           experience="5 yrs", match=81, blind=83, stage="sourced", badges=["Published writing"],
           skills=["Python", "Transformers", "Evaluation", "Git"],
           why=[Reason(kind="plus", text="Clear writing on evaluation pitfalls"),
                Reason(kind="minus", text="Fewer production repos than the brief asked for")],
           claims=[Claim(claim="Writes publicly about NLP evaluation", evidence="Three public articles with worked examples.", status="verified", source="demo", url="https://example.com/leela-nair")],
           evidence=[_ev("https://example.com/leela-nair", "Personal site (sample)", ["3 evaluation posts", "Citation list"])],
           timeline=2, hue=160, job_id=j, ev_source="personal site"),
        _c(id="dev-malhotra", name="Dev Malhotra", city="Bengaluru", headline="AI engineer · demos and fine-tunes",
           experience="2 yrs", match=74, blind=71, stage="sourced", badges=["1 claim unclear"],
           skills=["Python", "Hugging Face", "FastAPI"],
           why=[Reason(kind="plus", text="Ships small demos quickly"),
                Reason(kind="minus", text="Experience is shorter than the must-have range")],
           claims=[Claim(claim="Fine-tuned an open model for invoices", evidence="A Space demo exists. Training data is not described.", status="unclear", source="demo", url="https://huggingface.co/spaces/example-dev")],
           evidence=[_ev("https://huggingface.co/spaces/example-dev", "Hugging Face Space (sample)", ["Working demo", "No training card"])],
           timeline=2, hue=210, job_id=j, ev_source="Hugging Face"),
    ]


def _fe() -> list[Candidate]:
    j = "fe-remote"
    return [
        _c(id="riya-kapoor", name="Riya Kapoor", city="Pune", headline="Frontend developer · React and TypeScript",
           experience="4 yrs", match=91, blind=88, stage="verified", badges=["Claim verified", "Test passed"],
           skills=["React", "TypeScript", "Next.js", "CSS", "Testing Library"],
           why=[Reason(kind="plus", text="Live previews and a tidy component library on GitHub"),
                Reason(kind="plus", text="Work test handled empty and loading states")],
           claims=[Claim(claim="Ships React and TypeScript professionally", evidence="Several public Next.js repos with TypeScript strict mode.", status="verified", source="demo", url="https://github.com/example-riya"),
                   Claim(claim="Maintains an accessible component library", evidence="Storybook is public. Axe checks are documented.", status="verified", source="demo"),
                   Claim(claim="Led frontend for a 2M-user consumer app", evidence="No public confirmation of that scale. Ask in the interview.", status="unclear", source="demo")],
           evidence=[_ev("https://github.com/example-riya", "GitHub (sample)", ["Next.js apps", "Component library", "Preview links in README"])],
           work=WorkTestScore(score=90, status="passed", submitted="Yesterday"), timeline=5, hue=200, job_id=j),
        _c(id="samir-khan", name="Samir Khan", city="Remote", headline="Frontend engineer · design-system minded",
           experience="3 yrs", match=84, blind=82, stage="worktest", badges=["Test pending"],
           skills=["React", "TypeScript", "CSS", "Figma"],
           why=[Reason(kind="plus", text="Careful spacing and typography in public work"),
                Reason(kind="info", text="Work test in progress")],
           claims=[Claim(claim="Works from Figma to production CSS", evidence="A case write-up maps tokens to CSS variables.", status="verified", source="demo")],
           evidence=[_ev("https://github.com/example-samir", "GitHub (sample)", ["Token mapping PR", "Responsive layouts"])],
           work=WorkTestScore(score=0, status="pending", submitted="Not yet"), timeline=3, hue=30, job_id=j),
        _c(id="nisha-verma", name="Nisha Verma", city="Jaipur", headline="Web developer · React",
           experience="2 yrs", match=76, blind=78, stage="sourced", badges=["Fresher friendly"],
           skills=["React", "JavaScript", "HTML and CSS", "Git"],
           why=[Reason(kind="plus", text="Clean personal site"),
                Reason(kind="minus", text="Less TypeScript than the checklist asked for")],
           claims=[Claim(claim="Built and hosted a personal portfolio in React", evidence="Live site and repo match.", status="verified", source="demo", url="https://example.com/nisha")],
           evidence=[_ev("https://example.com/nisha", "Personal site (sample)", ["Portfolio", "Source link"])],
           timeline=2, hue=320, job_id=j),
    ]


def _design() -> list[Candidate]:
    j = "design-mum"
    return [
        _c(id="isha-menon", name="Isha Menon", city="Mumbai", headline="Product designer · SaaS and tools",
           experience="5 yrs", match=92, blind=89, stage="verified", badges=["Claim verified", "Test passed"],
           skills=["Figma", "User flows", "Design systems", "Prototyping"],
           why=[Reason(kind="plus", text="Strong Figma file hygiene and public case studies"),
                Reason(kind="plus", text="Work test was easy for a busy owner to scan")],
           claims=[Claim(claim="Public Figma and Behance case studies", evidence="Three case studies with before/after and outcomes.", status="verified", source="demo", url="https://www.behance.net/example-isha"),
                   Claim(claim="Built a design system used by 8 engineers", evidence="Figma library is public. Team size is not independently confirmed.", status="unclear", source="demo", url="https://www.figma.com/community/file/example-isha"),
                   Claim(claim="Award-winning Cannes work", evidence="No matching public record.", status="false", source="demo")],
           evidence=[_ev("https://www.behance.net/example-isha", "Behance (sample)", ["3 product case studies", "Outcome notes"]),
                     _ev("https://www.figma.com/community/file/example-isha", "Figma Community (sample)", ["Component library", "Auto layout used throughout"])],
           work=WorkTestScore(score=91, status="passed", submitted="2 days ago"), timeline=5, hue=330, job_id=j, ev_source="Behance, Figma"),
        _c(id="meera-iyer", name="Meera Iyer", city="Bengaluru", headline="UI designer · mobile and web",
           experience="3 yrs", match=83, blind=81, stage="worktest", badges=["Test pending"],
           skills=["Figma", "Visual design", "Prototyping"],
           why=[Reason(kind="plus", text="Crisp visual work on Dribbble"),
                Reason(kind="minus", text="Fewer end-to-end case studies")],
           claims=[Claim(claim="Regular Dribbble shots and a Figma profile", evidence="Public Dribbble and Figma files exist.", status="verified", source="demo", url="https://dribbble.com/example-meera")],
           evidence=[_ev("https://dribbble.com/example-meera", "Dribbble (sample)", ["Mobile UI shots", "A short prototype"])],
           work=WorkTestScore(score=0, status="pending", submitted="Not yet"), timeline=3, hue=18, job_id=j, ev_source="Dribbble"),
        _c(id="jai-deshmukh", name="Jai Deshmukh", city="Pune", headline="UX designer · research-led",
           experience="4 yrs", match=79, blind=82, stage="sourced", badges=["Research notes"],
           skills=["User flows", "Interviews", "Figma"],
           why=[Reason(kind="plus", text="Clear research notes attached to files"),
                Reason(kind="info", text="Visual polish is simpler than other shortlists")],
           claims=[Claim(claim="Publishes short UX write-ups", evidence="Two public articles with method and findings.", status="verified", source="demo", url="https://example.com/jai")],
           evidence=[_ev("https://example.com/jai", "Personal site (sample)", ["Research write-ups"])],
           timeline=2, hue=190, job_id=j, ev_source="personal site"),
    ]


def _mkt() -> list[Candidate]:
    j = "mkt-del"
    return [
        _c(id="aditi-ghosh", name="Aditi Ghosh", city="Delhi", headline="Digital marketer · performance and SEO",
           experience="6 yrs", match=90, blind=87, stage="interview", badges=["Claim verified", "Test passed"],
           skills=["Campaign planning", "SEO", "Google Ads", "Analytics"],
           why=[Reason(kind="plus", text="Public case write-ups with budget, channel and result"),
                Reason(kind="plus", text="Campaign brief was specific and easy to approve")],
           claims=[Claim(claim="Ran Google Ads and SEO for small businesses", evidence="Two public case studies with spend and leads.", status="verified", source="demo", url="https://www.linkedin.com/in/example-aditi"),
                   Claim(claim="Grew organic traffic 4x in six months", evidence="A chart is published. Raw analytics access is not.", status="unclear", source="demo")],
           evidence=[_ev("https://example.com/aditi-cases", "Case studies (sample)", ["Spend, channel, leads", "What was stopped when a campaign failed"])],
           work=WorkTestScore(score=87, status="passed", submitted="Yesterday"), timeline=5, hue=145, job_id=j, ev_source="published articles"),
        _c(id="nitin-bansal", name="Nitin Bansal", city="Gurugram", headline="Performance marketer · paid social",
           experience="3 yrs", match=80, blind=79, stage="sourced", badges=["Paid social"],
           skills=["Meta Ads", "Copy", "Analytics"],
           why=[Reason(kind="plus", text="Honest about a campaign that did not work"),
                Reason(kind="minus", text="Less SEO than the checklist")],
           claims=[Claim(claim="Manages Meta Ads for local services", evidence="A public recap names the offer and CPA range.", status="verified", source="demo")],
           evidence=[_ev("https://www.linkedin.com/in/example-nitin", "LinkedIn (sample)", ["Campaign recap posts"])],
           timeline=2, hue=25, job_id=j, ev_source="LinkedIn public"),
        _c(id="zara-ali", name="Zara Ali", city="Remote", headline="Content and campaign marketer",
           experience="4 yrs", match=77, blind=80, stage="worktest", badges=["Test pending"],
           skills=["Content calendar", "SEO", "Canva"],
           why=[Reason(kind="plus", text="Clear writing samples"),
                Reason(kind="info", text="Work test brief is out")],
           claims=[Claim(claim="Publishes campaign retrospectives", evidence="A Substack with two campaign reviews.", status="verified", source="demo", url="https://example.substack.com")],
           evidence=[_ev("https://example.substack.com", "Substack (sample)", ["Two campaign reviews"])],
           work=WorkTestScore(score=0, status="pending", submitted="Not yet"), timeline=3, hue=280, job_id=j, ev_source="published articles"),
    ]


def _acc() -> list[Candidate]:
    j = "acc-surat"
    def claims(*extra: Claim) -> list[Claim]:
        base = [
            Claim(claim="3 years with Tally Prime", evidence="Employer page lists the role from 2022. Work test used Tally correctly.", status="verified", source="demo"),
            Claim(claim="Files monthly GST returns (GSTR-1, GSTR-3B)", evidence="Work test return matched the sample data with one small slip.", status="verified", source="demo"),
            Claim(claim="Handled accounts for 40+ clients", evidence="No public source found. Ask in the interview.", status="unclear", source="demo"),
            Claim(claim="Advanced Excel (pivot tables, VLOOKUP)", evidence="Reconciliation sheet used pivot tables and XLOOKUP.", status="verified", source="demo"),
        ]
        for i, c in enumerate(extra):
            if i < len(base):
                base[i] = c
        return base
    return [
        _c(id="priya-desai", name="Priya Desai", city="Surat", headline="Accounts Executive · Tally Prime and GST",
           experience="3 yrs", match=92, blind=88, stage="verified", badges=["Claim verified", "Test passed"],
           skills=["Tally Prime", "GSTR-1", "GSTR-3B", "Bank reconciliation", "Excel"],
           why=[Reason(kind="plus", text="Has all four must-have skills from the checklist"),
                Reason(kind="plus", text="Work test scored 86% with clean GST working"),
                Reason(kind="minus", text="Client-count claim could not be checked")],
           claims=claims(),
           evidence=[_ev("https://portfolio.example.in/priya-d", "Personal portfolio (sample)", ["2 GST case studies", "Tally Prime certificate (2023)"])],
           work=WorkTestScore(score=86, status="passed", submitted="Today, 11:32"), timeline=5, hue=262, job_id=j, ev_source="portfolio"),
        _c(id="rohan-patel", name="Rohan Patel", city="Navsari", headline="Junior Accountant · Busy and Tally",
           experience="2 yrs", match=87, blind=84, stage="worktest", badges=["Test pending"],
           skills=["Tally ERP 9", "GSTR-1", "Excel", "TDS basics"],
           why=[Reason(kind="plus", text="Strong on GST filing basics"),
                Reason(kind="minus", text="Uses Tally ERP 9, not Tally Prime yet")],
           claims=claims(Claim(claim="2 years with Tally", evidence="Matches a public profile found via Crustdata.", status="verified", source="demo")),
           evidence=[_ev("https://portfolio.example.in/rohan-p", "Work samples (sample)", ["Sample invoices with GST breakup"])],
           work=WorkTestScore(score=0, status="pending", submitted="Not yet"), timeline=3, hue=24, job_id=j, ev_source="portfolio"),
        _c(id="vikram-joshi", name="Vikram Joshi", city="Bardoli", headline="Accountant · Textile trading firms",
           experience="6 yrs", match=78, blind=71, stage="verified", badges=["1 claim false"],
           skills=["Tally Prime", "GST", "E-way bills", "Excel"],
           why=[Reason(kind="plus", text="Long experience with trading firms"),
                Reason(kind="minus", text="CA Inter claim did not match the public page")],
           claims=[
               Claim(claim="3 years with Tally Prime", evidence="Employer page lists the role from 2022.", status="verified", source="demo"),
               Claim(claim="Files monthly GST returns (GSTR-1, GSTR-3B)", evidence="Work test matched with one slip.", status="verified", source="demo"),
               Claim(claim="Cleared CA Intermediate", evidence="Portfolio says 'preparing for CA Inter'. Resume says cleared.", status="false", source="demo"),
               Claim(claim="Advanced Excel (pivot tables, VLOOKUP)", evidence="Sheets used pivot tables and XLOOKUP.", status="verified", source="demo"),
           ],
           evidence=[_ev("https://portfolio.example.in/vikram-j", "Personal site (sample)", ["About page says preparing for CA Inter"])],
           work=WorkTestScore(score=68, status="review", submitted="Today, 09:15"), timeline=5, hue=210, job_id=j, ev_source="portfolio"),
        _c(id="imran-shaikh", name="Imran Shaikh", city="Surat", headline="Senior Accountant · GST audits",
           experience="7 yrs", match=89, blind=90, stage="offer", badges=["Claim verified", "Test passed"],
           skills=["Tally Prime", "GST audit", "TDS", "Bank reconciliation", "Excel"],
           why=[Reason(kind="plus", text="Has every skill on the checklist"),
                Reason(kind="plus", text="Work test scored 91%"),
                Reason(kind="info", text="Salary ask is at the top of the range")],
           claims=claims()[:2] + [Claim(claim="Led 2 GST audits", evidence="Audit summary posts found on the portfolio.", status="verified", source="demo"),
                                  Claim(claim="Advanced Excel (pivot tables, VLOOKUP)", evidence="Sheets used pivot tables and XLOOKUP.", status="verified", source="demo")],
           evidence=[_ev("https://portfolio.example.in/imran-s", "Professional site (sample)", ["GST audit checklist"])],
           work=WorkTestScore(score=91, status="passed", submitted="2 days ago"), timeline=5, hue=120, job_id=j, ev_source="portfolio"),
    ]


DEMO_BY_FAMILY: dict[str, list[Candidate]] = {
    "ai_ml": _ai(),
    "frontend": _fe(),
    "design": _design(),
    "marketing": _mkt(),
    "accounts": _acc(),
}

DEMO_CANDIDATES: list[Candidate] = [c for group in DEMO_BY_FAMILY.values() for c in group]

DEMO_SUBMISSION = {
    "candidate": "Ananya Rao",
    "candidateId": "ananya-rao",
    "submitted": "Today, 11:10",
    "timeTaken": "2 h 40 min",
    "files": [
        {"name": "README.md", "size": "6 KB"},
        {"name": "eval_notes.md", "size": "4 KB"},
    ],
    "note": "Repo at github.com/example-ananya/support-rag. Retrieval hit 4 of 5 sample questions. One miss was a poorly chunked table. I would add a simple human review set next week.",
}

DEMO_EVAL = [
    {"name": "Candidate A", "agent": 86, "manual": 84},
    {"name": "Candidate B", "agent": 68, "manual": 72},
    {"name": "Candidate C", "agent": 81, "manual": 79},
    {"name": "Candidate D", "agent": 91, "manual": 88},
    {"name": "Candidate E", "agent": 59, "manual": 70},
    {"name": "Candidate F", "agent": 77, "manual": 75},
]

DEMO_EVIDENCE_PAGES: dict[str, dict] = {
    "github": {"url": "https://github.com/example-ananya", "title": "GitHub profile (sample)", "snippet": "Public repos with READMEs and recent commits.", "status": "verified"},
    "hugging face": {"url": "https://huggingface.co/example-ananya", "title": "Hugging Face (sample)", "snippet": "A model card describes a fine-tune. Dataset details are limited.", "status": "unclear"},
    "huggingface": {"url": "https://huggingface.co/example-ananya", "title": "Hugging Face (sample)", "snippet": "A model card describes a fine-tune. Dataset details are limited.", "status": "unclear"},
    "kaggle": {"url": "https://www.kaggle.com/example-ananya", "title": "Kaggle (sample)", "snippet": "Public notebooks with scores and commentary.", "status": "verified"},
    "figma": {"url": "https://www.figma.com/community/file/example-isha", "title": "Figma Community (sample)", "snippet": "Component library with auto layout.", "status": "verified"},
    "behance": {"url": "https://www.behance.net/example-isha", "title": "Behance (sample)", "snippet": "Three product case studies with outcomes.", "status": "verified"},
    "dribbble": {"url": "https://dribbble.com/example-meera", "title": "Dribbble (sample)", "snippet": "Mobile UI shots and a short prototype.", "status": "verified"},
    "seo": {"url": "https://example.com/aditi-cases", "title": "Campaign case study (sample)", "snippet": "Budget, channel and leads for a six-month SEO engagement.", "status": "verified"},
    "tally": {"url": "https://portfolio.example.in/priya-d", "title": "Personal portfolio (sample)", "snippet": "Tally Prime certificate (2023) and voucher samples.", "status": "verified"},
    "gst": {"url": "https://portfolio.example.in/priya-d/gst-notes", "title": "GST notes (sample)", "snippet": "Posts on GSTR-3B and a sample GSTR-1 summary.", "status": "verified"},
    "gstr": {"url": "https://portfolio.example.in/priya-d/gst-notes", "title": "GST notes (sample)", "snippet": "GSTR-1 and GSTR-3B walkthrough with sample invoices.", "status": "verified"},
    "excel": {"url": "https://portfolio.example.in/kavya-i", "title": "Dashboard samples", "snippet": "Excel dashboard using pivot tables.", "status": "verified"},
    "client": {"url": "https://portfolio.example.in/search", "title": "Public web search (sample)", "snippet": "No public source found for the client-count claim.", "status": "unclear"},
    "ca inter": {"url": "https://portfolio.example.in/vikram-j", "title": "Personal site (sample)", "snippet": "About page says preparing for CA Inter, which conflicts with a 'cleared' claim.", "status": "false"},
    "ca intermediate": {"url": "https://portfolio.example.in/vikram-j", "title": "Personal site (sample)", "snippet": "About page says preparing for CA Inter, which conflicts with a 'cleared' claim.", "status": "false"},
    "neurips": {"url": "https://arxiv.org", "title": "Public record search (sample)", "snippet": "No matching publication record was found.", "status": "false"},
    "cannes": {"url": "https://www.behance.net/search", "title": "Public record search (sample)", "snippet": "No matching award record was found.", "status": "false"},
}


def seed_candidates_for_job(job_id: str, title: str = "Accountant", location: str = "") -> list[Candidate]:
    """Return labelled demo candidates for the detected role family."""
    tmpl = detect_role(f"{title} {location}")
    pool = DEMO_BY_FAMILY.get(tmpl.id) or DEMO_BY_FAMILY.get("frontend") or DEMO_CANDIDATES[:4]
    city = (location or "").split(",")[0].split("/")[0].strip() or None
    out: list[Candidate] = []
    for c in pool:
        clone = c.model_copy(deep=True)
        clone.job_id = job_id
        clone.id = f"{job_id}-{c.id}" if not c.id.startswith(f"{job_id}-") else c.id
        clone.data_source = "demo"
        if city and city.lower() not in {"india", "remote"} and clone.city.lower() in {"remote"}:
            pass
        out.append(clone)
    return out


def default_workspace_request() -> str:
    return "I need an AI engineer in Bengaluru or remote. Must know Python, PyTorch and Hugging Face."
