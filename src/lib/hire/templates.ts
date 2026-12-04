import type { Candidate, GradeResult, Reason, WorkTask } from "../types";
import { FORMATTED_TASK, RAW_TEST_INPUT } from "../mock/worktest";

/** Role templates the owner can pick in the new request box. Ids match the demo openings. */
export interface RoleTemplate {
  id: string;
  label: string;
  role: string;
  prompt: string;
  location: string;
  pay: string;
}

export const ROLE_TEMPLATES: RoleTemplate[] = [
  {
    id: "ai-blr",
    label: "AI Engineer",
    role: "AI Engineer",
    prompt: "An AI engineer who has shipped RAG or LLM features. Must know Python, PyTorch and Hugging Face.",
    location: "Bengaluru · Hybrid",
    pay: "₹18–28 LPA",
  },
  {
    id: "fe-remote",
    label: "Frontend Developer",
    role: "Frontend Developer",
    prompt: "A frontend developer who builds fast, accessible apps with React, TypeScript and Next.js.",
    location: "India · Remote",
    pay: "₹12–20 LPA",
  },
  {
    id: "design-mum",
    label: "UI/UX Designer",
    role: "UI/UX Designer",
    prompt: "A UI/UX designer with a public Figma portfolio and real design system work.",
    location: "Mumbai · Hybrid",
    pay: "₹10–16 LPA",
  },
  {
    id: "mkt-del",
    label: "Digital Marketer",
    role: "Digital Marketer",
    prompt: "A digital marketer who can plan campaigns end to end. SEO, Google Ads and analytics.",
    location: "Delhi NCR · On site",
    pay: "₹6–10 LPA",
  },
  {
    id: "acc-surat",
    label: "Accountant",
    role: "Accountant",
    prompt: "An accountant for my trading shop. Must know Tally Prime, GST returns and bank reconciliation.",
    location: "Surat · On site",
    pay: "₹20k–30k / month",
  },
];

export const LOCATIONS = [
  "India · Remote",
  "Bengaluru · Hybrid",
  "Mumbai · Hybrid",
  "Delhi NCR · On site",
  "Hyderabad · Hybrid",
  "Pune · Hybrid",
  "Surat · On site",
];

export const PAY_OPTIONS = ["Competitive", "₹20k–30k / month", "₹6–10 LPA", "₹10–16 LPA", "₹12–20 LPA", "₹18–28 LPA", "₹28 LPA+"];

export const templateById = (id?: string | null) => ROLE_TEMPLATES.find((t) => t.id === id);

/** Map free text to one of the demo openings for fixture skills and tests. Not used for the hire title. */
export function inferOpening(prompt: string): string {
  const p = prompt.toLowerCase();
  if (/\b(account(ant|ing|s)?|tally|gst|ca)\b/.test(p)) return "acc-surat";
  if (/\b(frontend|front-end|react|next\.js|typescript)\b/.test(p)) return "fe-remote";
  if (/\b(design(er)?|figma|ui\/ux|ux|ui)\b/.test(p)) return "design-mum";
  if (/\b(market(er|ing)?|seo|ads|campaigns?)\b/.test(p)) return "mkt-del";
  return "ai-blr";
}

const CITIES: [string, string][] = [
  ["delhi ncr", "Delhi NCR"],
  ["new delhi", "Delhi"],
  ["bangalore", "Bengaluru"],
  ["bengaluru", "Bengaluru"],
  ["gurugram", "Gurugram"],
  ["gurgaon", "Gurugram"],
  ["ahmedabad", "Ahmedabad"],
  ["hyderabad", "Hyderabad"],
  ["chandigarh", "Chandigarh"],
  ["chennai", "Chennai"],
  ["kolkata", "Kolkata"],
  ["mumbai", "Mumbai"],
  ["lucknow", "Lucknow"],
  ["indore", "Indore"],
  ["surat", "Surat"],
  ["noida", "Noida"],
  ["kochi", "Kochi"],
  ["pune", "Pune"],
  ["jaipur", "Jaipur"],
  ["delhi", "Delhi"],
];

const ACRONYMS = new Set(["ai", "ml", "ui", "ux", "hr", "qa", "gst", "sql", "it", "ios", "sde", "sre"]);

function titleCaseRole(value: string): string {
  return value
    .split(/\s+/)
    .map((w) => {
      const word = w.replace(/[.,]+$/g, "");
      if (ACRONYMS.has(word.toLowerCase())) return word.toUpperCase();
      if (!word) return word;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(" ")
    .trim();
}

/** Normalise a backend or typed location to "City · Mode" when we can. */
export function formatHireLocation(loc: string): string {
  const t = loc.trim();
  if (!t) return t;
  if (t.includes(" · ")) return t;
  if (/\//.test(t) && /remote/i.test(t)) {
    const city = t.split("/")[0].split(",")[0].trim();
    return city && !/^remote$/i.test(city) ? `${city} · Remote` : "India · Remote";
  }
  if (/^remote\b/i.test(t)) return "India · Remote";
  return t.replace(/,?\s*India$/i, "").trim() || t;
}

/** Role, city and work mode from the owner's prompt. Never defaults to a demo role. */
export function parseHireRequest(prompt: string): { role?: string; location?: string } {
  const raw = (prompt || "").replace(/\s+/g, " ").trim();
  if (!raw) return {};
  const lower = raw.toLowerCase();
  let city: string | undefined;
  for (const [key, label] of CITIES) {
    if (new RegExp(`\\b${key}\\b`).test(lower)) {
      city = label;
      break;
    }
  }
  if (!city) {
    const m = raw.match(/\b(?:in|at|near|from)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)/);
    const g = m?.[1]?.trim();
    if (g && !/^(India|Remote|Office)$/i.test(g)) city = g;
  }
  const mode = /\b(remote|wfh|work[\s-]?from[\s-]?home)\b/i.test(raw)
    ? "Remote"
    : /\bhybrid\b/i.test(raw)
      ? "Hybrid"
      : /\b(on[\s-]?site|in[\s-]?office)\b/i.test(raw)
        ? "On site"
        : undefined;
  let location: string | undefined;
  if (city && mode) location = `${city} · ${mode}`;
  else if (city) location = city;
  else if (mode === "Remote") location = "India · Remote";
  else if (mode) location = `India · ${mode}`;

  let role: string | undefined;
  const m = raw.match(/\b(?:hire|hiring|need|needed|looking for|want|wanted|recruit)\s+(?:an?\s+)?([A-Za-z][A-Za-z0-9 /+&.-]{2,40})/i);
  if (m) {
    const guess = m[1].replace(/\s+(?:in|at|who|that|with|for|to|from)\b[\s\S]*/i, "").trim().replace(/[.,]+$/g, "");
    if (guess.length > 2 && guess.length < 42 && !/^(someone|people|person)$/i.test(guess)) role = titleCaseRole(guess);
  }
  return { role, location };
}

interface TestPack {
  notes: string;
  task: WorkTask;
  files: string[];
  notesByRank: string[];
}

const ACC_TASK: WorkTask = {
  title: "GST and Tally work test",
  goal: "Show that you can record a month of sales in Tally and prepare a correct GSTR-1 summary.",
  steps: [
    "Use the sample sales register (32 invoices, 2 credit notes) we share with you.",
    "Post the invoices in Tally Prime and fix the one invoice with a wrong GSTIN.",
    "Prepare the GSTR-1 summary for the month (B2B and B2C).",
    "Reconcile the bank statement and explain the ₹4,200 difference.",
  ],
  deliverable: "A Tally backup or export, the GSTR-1 summary in Excel, and a short note.",
  time: "2 hours",
  rubric: [
    { item: "Correct Tally entries", weight: 35 },
    { item: "GSTR-1 summary is right", weight: 30 },
    { item: "Bank reconciliation", weight: 20 },
    { item: "Clear note for the owner", weight: 15 },
  ],
};

const FE_TASK: WorkTask = {
  title: "Accessible search list work test",
  goal: "Show that you can build a fast, accessible search and filter screen in Next.js.",
  steps: [
    "Use the provided JSON of 200 products.",
    "Build a search box and two filters with keyboard support.",
    "Keep the list fast while typing and show an empty state.",
    "Write a short note on the accessibility checks you ran.",
  ],
  deliverable: "A small repo with a README and a short screen recording.",
  time: "2 hours",
  rubric: [
    { item: "Working search and filters", weight: 35 },
    { item: "Accessibility and keyboard use", weight: 30 },
    { item: "Code clarity and types", weight: 20 },
    { item: "Clear README", weight: 15 },
  ],
};

const DESIGN_TASK: WorkTask = {
  title: "Onboarding flow design test",
  goal: "Show how you turn a messy onboarding flow into a clear one, with reasons.",
  steps: [
    "Review the current 6-screen onboarding flow we share in Figma.",
    "Find the three biggest problems and write them down.",
    "Redesign the flow in 3 to 4 screens using the existing components.",
    "Add a short note on what you would test with users first.",
  ],
  deliverable: "A Figma link with the new flow and a one-page note.",
  time: "3 hours",
  rubric: [
    { item: "Problems found and explained", weight: 30 },
    { item: "Quality of the new flow", weight: 35 },
    { item: "Use of the design system", weight: 20 },
    { item: "Research plan", weight: 15 },
  ],
};

const MKT_TASK: WorkTask = {
  title: "4-week campaign plan test",
  goal: "Show that you can plan a small, measurable campaign with a fixed budget.",
  steps: [
    "Use the product brief and the ₹50,000 monthly budget we share.",
    "Split the budget across search, social and SEO with reasons.",
    "Write two ad variants and one landing page headline.",
    "List the 3 numbers you will report every week.",
  ],
  deliverable: "A short plan in Google Docs or PDF, with a budget table.",
  time: "2 hours",
  rubric: [
    { item: "Budget split and reasons", weight: 30 },
    { item: "Ad and landing copy", weight: 25 },
    { item: "Measurement plan", weight: 30 },
    { item: "Clarity for the owner", weight: 15 },
  ],
};

export const TEST_PACKS: Record<string, TestPack> = {
  "ai-blr": {
    notes: RAW_TEST_INPUT,
    task: FORMATTED_TASK,
    files: ["rag-worktest.ipynb", "results-table.csv"],
    notesByRank: [
      "Used a small embedding index and a rerank step. Question 6 cited the wrong paragraph, so I added an overlap check.",
      "Built a BM25 + dense hybrid. Citations work, but two answers are long. Added a short eval table.",
      "Simple dense retrieval with citations. Ran out of time for the failure note, added a short version.",
      "Got retrieval working for 6 of 8 questions. Explained where chunking broke on the policy notes.",
    ],
  },
  "fe-remote": {
    notes: "short task. build a product search with 2 filters in next.js, must work with keyboard and screen reader. fast while typing. 2 hours max",
    task: FE_TASK,
    files: ["search-list.zip", "demo.mp4"],
    notesByRank: [
      "Debounced search, roving focus on filters, and an aria-live result count.",
      "Search and filters work. Kept the list virtualised so typing stays fast.",
      "Working filters with labels. Did not finish the empty state polish.",
      "Search works, filters partly done. Wrote down what I would fix next.",
    ],
  },
  "design-mum": {
    notes: "they should fix our onboarding. 6 screens now, too long. use our figma components. say what to test with users. 3 hours",
    task: DESIGN_TASK,
    files: ["onboarding-v2.fig", "notes.pdf"],
    notesByRank: [
      "Cut the flow to 3 screens and moved KYC later. Note lists 3 tests to run.",
      "Merged two steps and fixed the empty states. Used the existing tokens.",
      "Clean screens, but kept 5 steps. Research plan is short.",
      "Visual refresh with fewer structural changes.",
    ],
  },
  "mkt-del": {
    notes: "plan a 4 week campaign with 50k a month. split budget, write 2 ads, say what numbers to report weekly. 2 hours",
    task: MKT_TASK,
    files: ["campaign-plan.pdf", "budget.xlsx"],
    notesByRank: [
      "60% search, 25% social, 15% SEO content. Weekly CPL, lead quality and organic clicks.",
      "Budget split is clear. Ads tested two angles. Reporting covers spend and leads.",
      "Good copy, lighter on measurement.",
      "Plan covers channels but not weekly numbers.",
    ],
  },
  "acc-surat": {
    notes: "give a GST and Tally task. 1 month sales register, find the wrong GSTIN, make GSTR-1 summary, do bank reco. 2 hours max",
    task: ACC_TASK,
    files: ["tally-export.xml", "gstr1-summary.xlsx"],
    notesByRank: [
      "Fixed the wrong GSTIN with a credit note. Bank difference was a missed bank charge.",
      "All invoices posted. GSTR-1 matches. Bank reco note is short.",
      "Entries are right, B2C summary had one rounding issue.",
      "Posted most entries. Could not finish the bank reconciliation.",
    ],
  },
};

export const testPackFor = (openingId: string) => TEST_PACKS[openingId] ?? TEST_PACKS["ai-blr"];

/** Read an hour count from rough notes ("2 hours max") so the formatted task keeps the owner's time limit. */
export function hoursFromNotes(notes: string): string | null {
  const m = notes.match(/(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours)\b/i);
  if (!m) return null;
  const n = Number(m[1]);
  return `${n} hour${n === 1 ? "" : "s"}`;
}

/** Work test score Proof gives a candidate. Uses the recorded test score when there is one. */
export function scoreFor(c: Candidate): number {
  if (c.workTest && c.workTest.score > 0) return c.workTest.score;
  return Math.max(55, c.blindScore - 5);
}

export const PASS_MARK = 75;

/** Deterministic, explainable grade: points per rubric item that add up to the score. */
export function gradeFor(c: Candidate, task: WorkTask, rank: number): GradeResult {
  const score = scoreFor(c);
  const swing = [4, -6, 3, -2];
  let used = 0;
  const parts = task.rubric.map((r, i) => {
    const ratio = Math.min(1, Math.max(0.3, score / 100 + swing[(i + rank) % swing.length] / 100));
    const pts = i === task.rubric.length - 1 ? 0 : Math.round(r.weight * ratio);
    used += pts;
    return { ...r, pts };
  });
  const last = parts[parts.length - 1];
  last.pts = Math.min(last.weight, Math.max(0, score - used));
  const reasons: Reason[] = parts.map((p) => ({
    kind: p.pts / p.weight >= 0.8 ? "plus" : "minus",
    text: `${p.pts} of ${p.weight} on ${p.item.toLowerCase()}`,
  }));
  const checks: GradeResult["checks"] = parts.map((p) => ({
    ok: p.pts / p.weight >= 0.8 ? true : "warn",
    text: `${p.item}: ${p.pts}/${p.weight}`,
  }));
  checks.push({ ok: true, text: "Submitted inside the time limit" });
  return { score: parts.reduce((s, p) => s + p.pts, 0), checks, reasons };
}
