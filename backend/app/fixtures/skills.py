from __future__ import annotations

from dataclasses import dataclass, field


@dataclass(frozen=True)
class SkillDef:
    id: str
    name: str
    aliases: tuple[str, ...]
    related: tuple[str, ...] = ()
    category: str = "Accounts"
    home: str = "experience"
    learn: tuple[str, ...] = ()


def _s(
    id: str,
    name: str,
    aliases: list[str],
    related: list[str] | None = None,
    category: str = "Accounts",
    home: str = "experience",
    learn: list[str] | None = None,
) -> SkillDef:
    return SkillDef(
        id=id,
        name=name,
        aliases=tuple(aliases),
        related=tuple(related or ()),
        category=category,
        home=home,
        learn=tuple(learn or ()),
    )


SKILLS: list[SkillDef] = [
    _s("tally", "Tally Prime", ["tally prime", "tally erp 9", "tally erp", "tally"], learn=["Watch a free Tally Prime beginner course", "Make a sample company and post 20 vouchers"]),
    _s("gst", "GST", ["gst", "goods and services tax"], learn=["Read the GST portal help pages", "Make 5 sample tax invoices"]),
    _s("gstr1", "GSTR-1", ["gstr-1", "gstr 1", "gstr1"], related=["gst"]),
    _s("gstr3b", "GSTR-3B", ["gstr-3b", "gstr 3b", "gstr3b"], related=["gst"]),
    _s("bankrec", "Bank reconciliation", ["bank reconciliation", "bank reco", "bank rec", "brs", "bank statement reconciliation"]),
    _s("tds", "TDS", ["tds", "tax deducted at source"]),
    _s("eway", "E-way bill", ["e-way bill", "eway bill", "e way bill", "e-waybill", "eway"]),
    _s("payroll", "Payroll", ["payroll", "salary processing", "pf and esi", "pf esi"]),
    _s("ledger", "Ledger posting", ["ledger", "ledgers", "ledger posting", "journal entries", "journal entry"]),
    _s("invoicing", "Invoicing", ["invoicing", "billing", "invoice", "invoices"]),
    _s("busy", "Busy accounting", ["busy software", "busy accounting", "busy"]),
    _s("inventory", "Inventory management", ["inventory", "stock management", "stock register", "stock registers"], category="Business"),
    _s("excel", "MS Excel", ["ms excel", "microsoft excel", "excel", "spreadsheets"], category="Office tools", home="projects"),
    _s("pivot", "Pivot tables", ["pivot table", "pivot tables", "pivots"], related=["excel", "ms excel"], category="Office tools", home="projects"),
    _s("lookups", "VLOOKUP / XLOOKUP", ["vlookup", "xlookup", "hlookup", "lookup", "lookups"], related=["excel"], category="Office tools", home="projects"),
    _s("word", "MS Word", ["ms word", "microsoft word", "word"], category="Office tools", home="projects"),
    _s("powerpoint", "PowerPoint", ["powerpoint", "power point", "ms powerpoint"], category="Office tools", home="projects"),
    _s("gstin", "GSTIN handling", ["gstin", "gst number"], related=["gst"]),
    _s("python", "Python", ["python"], category="Tech", home="projects"),
    _s("javascript", "JavaScript", ["javascript", "js"], category="Tech", home="projects"),
    _s("react", "React", ["react", "react.js", "reactjs"], category="Tech", home="projects"),
    _s("sql", "SQL", ["sql", "mysql", "postgresql", "postgres"], category="Tech", home="projects"),
    _s("excel_macros", "Excel macros", ["macros", "vba", "excel vba"], related=["excel"], category="Office tools", home="projects"),
    _s("communication", "Communication", ["communication", "written communication", "verbal communication"], category="Soft skills", home="experience"),
    _s("gujarati", "Gujarati", ["gujarati"], category="Language", home="experience"),
    _s("hindi", "Hindi", ["hindi"], category="Language", home="experience"),
    _s("english", "English", ["english"], category="Language", home="experience"),
    _s("sales", "Sales", ["sales", "b2b", "b2c", "business development"], category="Business"),
    _s("crm", "CRM", ["crm", "zoho crm", "salesforce"], category="Business", home="projects"),
    _s("customer_support", "Customer support", ["customer support", "customer service", "support"], category="Soft skills"),
    _s("whatsapp", "WhatsApp etiquette", ["whatsapp"], category="Soft skills"),
    _s("barcode", "Barcode billing", ["barcode", "barcode billing"], category="Business"),
    _s("ca_inter", "CA Intermediate", ["ca intermediate", "ca inter"], category="Accounts"),
    _s("pytorch", "PyTorch", ["pytorch", "torch"], category="Tech", home="projects"),
    _s("tensorflow", "TensorFlow", ["tensorflow", "keras"], category="Tech", home="projects"),
    _s("huggingface", "Hugging Face", ["hugging face", "huggingface", "transformers"], category="Tech", home="projects"),
    _s("langchain", "LangChain", ["langchain", "langgraph", "rag"], category="Tech", home="projects"),
    _s("llm", "LLMs", ["llm", "llms", "large language model", "gpt", "llama"], category="Tech", home="projects"),
    _s("kaggle", "Kaggle", ["kaggle"], category="Tech", home="projects"),
    _s("figma", "Figma", ["figma"], category="Tech", home="projects"),
    _s("seo_skill", "SEO", ["seo", "search engine optimization"], category="Business", home="projects"),
    _s("google_ads", "Google Ads", ["google ads", "adwords", "ppc"], category="Business"),
    _s("meta_ads", "Meta Ads", ["meta ads", "facebook ads", "instagram ads"], category="Business"),
    _s("analytics", "Analytics", ["analytics", "ga4", "google analytics", "mixpanel"], category="Business", home="projects"),
    _s("copywriting", "Copywriting", ["copywriting", "copy writer"], category="Business", home="projects"),
]


SKILL_BY_ID: dict[str, SkillDef] = {s.id: s for s in SKILLS}


def skill_by_id(skill_id: str) -> SkillDef | None:
    return SKILL_BY_ID.get(skill_id)


def mentions(text: str, skill: SkillDef) -> bool:
    t = " " + text.lower() + " "
    for alias in skill.aliases:
        if alias.lower() in t:
            return True
    return False


def related_found(text: str, skill: SkillDef) -> str | None:
    t = " " + text.lower() + " "
    for rel in skill.related:
        other = SKILL_BY_ID.get(rel)
        if other and mentions(text, other):
            return other.name
        if rel.lower() in t:
            return rel
    return None
