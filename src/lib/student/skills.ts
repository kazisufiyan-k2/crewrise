/**
 * Skills dictionary used by Rise to read job posts and resumes.
 * Everything runs in the browser. A backend (Gemini) can replace or extend this later.
 */
export type SkillHome = "experience" | "projects";

export interface SkillDef {
  id: string;
  name: string;
  /** exact phrases that count as a real mention */
  aliases: string[];
  /** weaker signals. If only these are found, the skill is shown as Unclear */
  related?: string[];
  category: "Accounts" | "Office tools" | "Tech" | "Business" | "Language" | "Soft skills";
  /** where a proof line for this skill usually belongs */
  home: SkillHome;
  /** free, simple learning steps */
  learn?: string[];
}

const S = (d: SkillDef) => d;

export const SKILLS: SkillDef[] = [
  // Accounts
  S({ id: "tally", name: "Tally Prime", aliases: ["tally prime", "tally erp 9", "tally erp", "tally"], category: "Accounts", home: "experience", learn: ["Watch the free Tally Prime beginner course", "Make a sample company and post 20 vouchers", "Print a trial balance and keep it as proof"] }),
  S({ id: "gst", name: "GST", aliases: ["gst", "goods and services tax"], category: "Accounts", home: "experience", learn: ["Read the basics on the GST portal help pages", "Make 5 sample tax invoices with correct GST", "Write a one page note on input tax credit"] }),
  S({ id: "gstr1", name: "GSTR-1", aliases: ["gstr-1", "gstr 1", "gstr1"], related: ["gst"], category: "Accounts", home: "experience", learn: ["Learn B2B and B2C sections of GSTR-1", "Prepare a sample GSTR-1 from 30 invoices", "Compare your summary with the portal format"] }),
  S({ id: "gstr3b", name: "GSTR-3B", aliases: ["gstr-3b", "gstr 3b", "gstr3b"], related: ["gst"], category: "Accounts", home: "experience", learn: ["Learn how tax liability and ITC appear in GSTR-3B", "File a practice return with sample data", "Note the 3 most common mistakes"] }),
  S({ id: "bankrec", name: "Bank reconciliation", aliases: ["bank reconciliation", "bank reco", "bank rec", "brs", "bank statement reconciliation"], category: "Accounts", home: "experience", learn: ["Learn why bank and book balances differ", "Reconcile one sample month step by step", "Write down cheque and UPI timing gaps"] }),
  S({ id: "tds", name: "TDS", aliases: ["tds", "tax deducted at source"], category: "Accounts", home: "experience" }),
  S({ id: "eway", name: "E-way bill", aliases: ["e-way bill", "eway bill", "e way bill", "e-waybill", "eway"], category: "Accounts", home: "experience" }),
  S({ id: "payroll", name: "Payroll", aliases: ["payroll", "salary processing", "pf and esi", "pf esi"], category: "Accounts", home: "experience" }),
  S({ id: "ledger", name: "Ledger posting", aliases: ["ledger", "ledgers", "ledger posting", "journal entries", "journal entry"], category: "Accounts", home: "experience" }),
  S({ id: "invoicing", name: "Invoicing", aliases: ["invoicing", "billing", "invoice", "invoices"], category: "Accounts", home: "experience" }),
  S({ id: "busy", name: "Busy accounting", aliases: ["busy software", "busy accounting", "busy"], category: "Accounts", home: "experience" }),
  S({ id: "inventory", name: "Inventory management", aliases: ["inventory", "stock management", "stock register", "stock registers"], category: "Business", home: "experience" }),
  // Office tools
  S({ id: "excel", name: "MS Excel", aliases: ["ms excel", "microsoft excel", "excel", "spreadsheets"], category: "Office tools", home: "projects", learn: ["Finish a free Excel basics course", "Rebuild one real sheet (stock or expenses) from scratch", "Keep the file in a small portfolio"] }),
  S({ id: "pivot", name: "Pivot tables", aliases: ["pivot table", "pivot tables", "pivots"], related: ["excel", "ms excel"], category: "Office tools", home: "projects", learn: ["Learn rows, columns and values in a pivot table", "Summarise 200 rows of sample sales", "Add a chart and save it as proof"] }),
  S({ id: "lookups", name: "VLOOKUP / XLOOKUP", aliases: ["vlookup", "xlookup", "hlookup", "lookup", "lookups"], related: ["excel", "ms excel"], category: "Office tools", home: "projects", learn: ["Learn VLOOKUP, then XLOOKUP", "Match two small lists with them", "Note when each one fails"] }),
  S({ id: "msoffice", name: "MS Office", aliases: ["ms office", "microsoft office", "ms word", "microsoft word", "powerpoint", "ms powerpoint"], category: "Office tools", home: "projects" }),
  S({ id: "gsheets", name: "Google Sheets", aliases: ["google sheets", "google sheet", "g sheets"], category: "Office tools", home: "projects" }),
  S({ id: "typing", name: "Typing", aliases: ["typing", "data entry"], category: "Office tools", home: "experience" }),
  // Tech
  S({ id: "python", name: "Python", aliases: ["python"], category: "Tech", home: "projects", learn: ["Do a free Python basics course", "Build a small script that reads a CSV", "Put it on GitHub with a short README"] }),
  S({ id: "sql", name: "SQL", aliases: ["sql", "mysql", "postgresql", "postgres"], category: "Tech", home: "projects", learn: ["Learn SELECT, WHERE, JOIN and GROUP BY", "Query a free sample database", "Save 5 queries with notes"] }),
  S({ id: "javascript", name: "JavaScript", aliases: ["javascript", "js", "es6"], category: "Tech", home: "projects" }),
  S({ id: "typescript", name: "TypeScript", aliases: ["typescript"], category: "Tech", home: "projects" }),
  S({ id: "react", name: "React", aliases: ["react", "reactjs", "react.js"], category: "Tech", home: "projects" }),
  S({ id: "nextjs", name: "Next.js", aliases: ["next.js", "nextjs"], category: "Tech", home: "projects" }),
  S({ id: "node", name: "Node.js", aliases: ["node.js", "nodejs", "node js"], category: "Tech", home: "projects" }),
  S({ id: "html", name: "HTML and CSS", aliases: ["html", "css", "html5", "css3"], category: "Tech", home: "projects" }),
  S({ id: "git", name: "Git and GitHub", aliases: ["git", "github"], category: "Tech", home: "projects" }),
  S({ id: "java", name: "Java", aliases: ["java"], category: "Tech", home: "projects" }),
  S({ id: "cpp", name: "C++", aliases: ["c++"], category: "Tech", home: "projects" }),
  S({ id: "rest", name: "REST APIs", aliases: ["rest api", "rest apis", "restful", "api integration", "apis"], category: "Tech", home: "projects" }),
  S({ id: "ml", name: "Machine learning", aliases: ["machine learning", "ml models", "scikit-learn", "sklearn"], category: "Tech", home: "projects" }),
  S({ id: "powerbi", name: "Power BI", aliases: ["power bi", "powerbi"], category: "Tech", home: "projects" }),
  S({ id: "figma", name: "Figma", aliases: ["figma"], category: "Tech", home: "projects" }),
  S({ id: "pytorch", name: "PyTorch", aliases: ["pytorch", "torch"], category: "Tech", home: "projects", learn: ["Complete a short PyTorch intro", "Train a small model on a public dataset", "Save the notebook as proof"] }),
  S({ id: "huggingface", name: "Hugging Face", aliases: ["hugging face", "huggingface", "transformers"], category: "Tech", home: "projects", learn: ["Load a model from the Hub", "Write a short model card", "Share a public Space or notebook"] }),
  S({ id: "langchain", name: "LangChain", aliases: ["langchain", "langgraph"], category: "Tech", home: "projects" }),
  S({ id: "rag", name: "RAG", aliases: ["rag", "retrieval augmented generation", "retrieval-augmented", "retrieval pipeline", "retrieval or rag"], category: "Tech", home: "projects" }),
  S({ id: "fastapi", name: "FastAPI", aliases: ["fastapi"], category: "Tech", home: "projects" }),
  S({ id: "designsystems", name: "Design systems", aliases: ["design system", "design systems"], category: "Tech", home: "projects" }),
  S({ id: "research", name: "User research", aliases: ["user research", "user interviews", "usability testing"], category: "Tech", home: "experience" }),
  S({ id: "prototyping", name: "Prototyping", aliases: ["prototyping", "prototype", "interactive prototype"], category: "Tech", home: "projects" }),
  // Business
  S({ id: "sales", name: "Sales", aliases: ["sales", "selling", "lead generation", "b2b sales"], category: "Business", home: "experience" }),
  S({ id: "crm", name: "CRM tools", aliases: ["crm", "zoho crm", "hubspot", "salesforce"], category: "Business", home: "experience" }),
  S({ id: "support", name: "Customer support", aliases: ["customer support", "customer service", "client support", "helpdesk", "help desk"], category: "Business", home: "experience" }),
  S({ id: "whatsapp", name: "WhatsApp Business", aliases: ["whatsapp business", "whatsapp"], category: "Business", home: "experience" }),
  S({ id: "socialmedia", name: "Social media", aliases: ["social media", "instagram", "facebook ads", "content creation"], category: "Business", home: "projects" }),
  S({ id: "seo", name: "SEO", aliases: ["seo", "search engine optimization"], category: "Business", home: "projects" }),
  S({ id: "googleads", name: "Google Ads", aliases: ["google ads", "adwords", "paid search", "paid ads"], category: "Business", home: "experience" }),
  S({ id: "campaigns", name: "Campaign planning", aliases: ["campaign planning", "campaigns", "media plan"], category: "Business", home: "experience" }),
  S({ id: "analytics", name: "Analytics", aliases: ["analytics", "ga4", "google analytics", "mixpanel"], category: "Business", home: "projects" }),
  S({ id: "copywriting", name: "Copywriting", aliases: ["copywriting", "copy writer", "landing-page briefs"], category: "Business", home: "projects" }),
  S({ id: "purchase", name: "Purchase and vendors", aliases: ["purchase orders", "vendor management", "procurement", "vendor"], category: "Business", home: "experience" }),
  S({ id: "reporting", name: "MIS reporting", aliases: ["mis", "mis reports", "mis reporting", "mis report"], category: "Business", home: "projects" }),
  // Languages
  S({ id: "english", name: "English", aliases: ["english"], category: "Language", home: "experience" }),
  S({ id: "hindi", name: "Hindi", aliases: ["hindi"], category: "Language", home: "experience" }),
  S({ id: "gujarati", name: "Gujarati", aliases: ["gujarati"], category: "Language", home: "experience" }),
  S({ id: "marathi", name: "Marathi", aliases: ["marathi"], category: "Language", home: "experience" }),
  // Soft skills
  S({ id: "communication", name: "Communication", aliases: ["communication", "communication skills", "verbal communication", "written communication"], category: "Soft skills", home: "experience" }),
  S({ id: "teamwork", name: "Teamwork", aliases: ["teamwork", "team player", "collaboration"], category: "Soft skills", home: "experience" }),
  S({ id: "attention", name: "Attention to detail", aliases: ["attention to detail", "detail oriented", "detail-oriented", "accuracy"], category: "Soft skills", home: "experience" }),
  S({ id: "timemgmt", name: "Time management", aliases: ["time management", "meeting deadlines", "deadlines"], category: "Soft skills", home: "experience" }),
  S({ id: "problem", name: "Problem solving", aliases: ["problem solving", "problem-solving"], category: "Soft skills", home: "projects" }),
  S({ id: "leadership", name: "Leadership", aliases: ["leadership", "team lead", "led a team"], category: "Soft skills", home: "experience" }),
];

export const SKILL_BY_ID: Record<string, SkillDef> = Object.fromEntries(SKILLS.map((s) => [s.id, s]));

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const cache = new Map<string, RegExp>();
/** Build a safe, case-insensitive matcher for a phrase. Spaces and hyphens match each other. */
export function phraseRegex(phrase: string): RegExp {
  const hit = cache.get(phrase);
  if (hit) return hit;
  const body = esc(phrase.toLowerCase()).replace(/(\\-|\s)+/g, "[\\s\\-]*");
  const re = new RegExp(`(?<![a-z0-9+#])${body}(?![a-z0-9+#])`, "i");
  cache.set(phrase, re);
  return re;
}

export const hasPhrase = (text: string, phrase: string) => phraseRegex(phrase).test(text);
export const mentions = (text: string, def: SkillDef) => def.aliases.some((a) => hasPhrase(text, a));
/** Returns the name of the related skill found in the text, if any. */
export function relatedFound(text: string, def: SkillDef): string | null {
  for (const r of def.related ?? []) {
    const d = SKILL_BY_ID[r];
    if (d && mentions(text, d)) return d.name;
    if (hasPhrase(text, r)) return r.toUpperCase() === r ? r : r.charAt(0).toUpperCase() + r.slice(1);
  }
  return null;
}

/** Fix casing of known skill names inside a sentence, for example gstr-3b to GSTR-3B. */
export function canonicalCase(text: string): string {
  let out = text;
  for (const d of SKILLS) {
    for (const a of d.aliases) {
      if (a.toLowerCase() === d.name.toLowerCase() && /[A-Z0-9]/.test(d.name.slice(1))) {
        out = out.replace(new RegExp(phraseRegex(a).source, "gi"), d.name);
      }
    }
  }
  return out;
}
