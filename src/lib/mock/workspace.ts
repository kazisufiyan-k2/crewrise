import type { ActivityItem, ChatMessage, ScreeningQuestion, SkillItem } from "../types";
import { candidatesForJob } from "./candidates";

export const OWNER_REQUEST =
  "I need an AI engineer in Bengaluru or remote. Must know Python, PyTorch and Hugging Face.";

type WorkspacePack = {
  request: string;
  chat: ChatMessage[];
  skills: SkillItem[];
  questions: ScreeningQuestion[];
  activity: ActivityItem[];
};

const pack = (
  request: string,
  chips: string[],
  found: string,
  proof: string,
  approval: string,
  skills: SkillItem[],
  questions: ScreeningQuestion[],
  activityLead: string,
): WorkspacePack => ({
  request,
  chat: [
    {
      id: "m1",
      from: "captain",
      think: 900,
      text: "Got it. Here is my plan for this hire. I will stop and ask you before anything is sent to candidates.",
      steps: [
        { agent: "scout", label: "Turn the request into a skills checklist" },
        { agent: "scout", label: "Find candidates from resumes and Crustdata" },
        { agent: "scout", label: "Write screening questions" },
        { agent: "proof", label: "Verify claims and portfolios with Olostep" },
        { agent: "captain", label: "Ask you to approve the shortlist" },
      ],
    },
    {
      id: "m2",
      from: "scout",
      think: 1400,
      text: `Skills checklist is ready. ${skills.filter((s) => s.level === "Must have").length} must-have skills and ${skills.filter((s) => s.level !== "Must have").length} good to have.`,
      chips,
    },
    {
      id: "m3",
      from: "scout",
      think: 1700,
      text: found,
    },
    {
      id: "m4",
      from: "proof",
      think: 1800,
      text: proof,
    },
    {
      id: "m5",
      from: "captain",
      think: 1000,
      text: approval,
    },
  ],
  skills,
  questions,
  activity: [
    { id: "a1", agent: "owner", text: activityLead, time: "10:00" },
    { id: "a2", agent: "captain", text: "Made a 5 step plan", time: "10:00", tool: "LangGraph" },
    { id: "a3", agent: "scout", text: `Built skills checklist (${skills.length} items)`, time: "10:01", tool: "Gemini" },
    { id: "a4", agent: "scout", text: "Searched candidate profiles for this role", time: "10:02", tool: "Crustdata" },
    { id: "a5", agent: "scout", text: "Parsed uploaded resumes", time: "10:03", tool: "Gemini" },
    { id: "a6", agent: "proof", text: "Opened public work and portfolio pages", time: "10:15", tool: "Olostep" },
    { id: "a7", agent: "proof", text: "Checked claims and marked evidence", time: "10:21", tool: "Olostep" },
    { id: "a8", agent: "captain", text: "Paused for owner approval", time: "10:22" },
  ],
});

const WORKSPACES: Record<string, WorkspacePack> = {
  "ai-blr": pack(
    OWNER_REQUEST,
    ["Python", "PyTorch", "Hugging Face", "RAG"],
    "Found 18 people. 12 via Crustdata and 6 from uploaded resumes. 5 match the must-have skills. Ranked list is in the Candidates tab.",
    "Checked the top 4 with Olostep. 3 claims verified for Ananya Rao on GitHub and Hugging Face. One production-traffic claim is still unclear.",
    "Next step needs you. Should I send the retrieval work test to the top candidates? Nothing goes out until you approve.",
    [
      { skill: "Python for model and data work", level: "Must have", why: "You asked for a hands-on AI engineer" },
      { skill: "PyTorch", level: "Must have", why: "You named it as a must-have skill" },
      { skill: "Hugging Face Transformers", level: "Must have", why: "Needed to fine-tune and ship open models" },
      { skill: "RAG / retrieval pipelines", level: "Must have", why: "Typical work for this role family" },
      { skill: "Evaluation and error analysis", level: "Good to have", why: "Helps you trust model quality" },
      { skill: "LangChain or similar tooling", level: "Good to have", why: "Speeds up assistant prototypes" },
    ],
    [
      { type: "Practical", q: "A retrieval system answers confidently from the wrong document. How do you find and fix that?", checks: "Talks about evaluation, chunking, and citation checks" },
      { type: "Experience", q: "Which open models have you fine-tuned, and how did you judge the result?", checks: "Names a model, a dataset and a metric" },
      { type: "Practical", q: "Your GPU budget is tight. How do you choose between a small local model and an API?", checks: "Trade-offs on cost, latency and quality" },
      { type: "Situation", q: "A stakeholder wants the assistant live next week. What do you ship first?", checks: "Scopes an MVP without skipping evaluation" },
    ],
    "Created the request for AI Engineer, Bengaluru",
  ),
  "fe-remote": pack(
    "I need a frontend developer, remote in India. React, TypeScript and Next.js.",
    ["React", "TypeScript", "Next.js", "Accessibility"],
    "Found 14 people, mostly remote in India. 4 match the must-have skills closely. Ranked list is in the Candidates tab.",
    "Checked the top 3 with Olostep. Riya Kapoor's Next.js work and accessibility notes verified. One design-system claim is modest in scope.",
    "Next step needs you. Should I send the frontend work test to the top candidates? Nothing goes out until you approve.",
    [
      { skill: "React", level: "Must have", why: "Core to the product you described" },
      { skill: "TypeScript", level: "Must have", why: "You named it as a must-have skill" },
      { skill: "Next.js", level: "Must have", why: "Needed for the app stack" },
      { skill: "Accessibility", level: "Must have", why: "Public work should be usable" },
      { skill: "Testing (Jest / Playwright)", level: "Good to have", why: "Reduces regressions" },
      { skill: "Design system work", level: "Good to have", why: "Helps a growing product stay consistent" },
    ],
    [
      { type: "Practical", q: "A page fails a keyboard audit. What do you check first?", checks: "Focus order, labels and semantics" },
      { type: "Experience", q: "Tell me about a Next.js app you shipped and how you structured data fetching.", checks: "Names App Router or pages, and a real trade-off" },
      { type: "Practical", q: "TypeScript starts throwing errors after a library upgrade. How do you proceed?", checks: "Isolates types without blocking the release" },
    ],
    "Created the request for Frontend Developer, Remote",
  ),
  "design-mum": pack(
    "I need a UI/UX designer in Mumbai. Figma and a public portfolio are must-haves.",
    ["Figma", "Design systems", "User research", "Prototyping"],
    "Found 11 designers. 3 have a public Figma portfolio that matches this brief.",
    "Checked the top 3 with Olostep. Isha Menon's design system file verified. Interview-count claim is still unclear.",
    "Next step needs you. Should I send the design work test to the top candidates? Nothing goes out until you approve.",
    [
      { skill: "Figma", level: "Must have", why: "You asked for a public Figma portfolio" },
      { skill: "Design systems", level: "Must have", why: "Needed for a consistent product" },
      { skill: "User research", level: "Must have", why: "Decisions should be based on evidence" },
      { skill: "Prototyping", level: "Must have", why: "Stakeholders need to try the flow" },
      { skill: "UX writing", level: "Good to have", why: "Improves empty and error states" },
    ],
    [
      { type: "Practical", q: "A stakeholder wants more colour before the flow is clear. What do you do?", checks: "Protects structure before polish" },
      { type: "Experience", q: "Walk me through a Figma file you would share in a review.", checks: "Tokens, variants and a prototype" },
      { type: "Situation", q: "Research time is cut in half. How do you still learn something useful?", checks: "Lightweight research plan" },
    ],
    "Created the request for UI/UX Designer, Mumbai",
  ),
  "mkt-del": pack(
    "I need a digital marketer in Delhi. Campaign planning, SEO and paid ads.",
    ["SEO", "Google Ads", "Campaign planning", "Analytics"],
    "Found 9 marketers in Delhi NCR. 3 have campaign work that can be reviewed.",
    "Checked the top 2 with Olostep. Aditi Ghosh's ads structure verified. Traffic-growth figures are still self-reported.",
    "Next step needs you. Should I send the campaign work test to the top candidates? Nothing goes out until you approve.",
    [
      { skill: "SEO", level: "Must have", why: "You named it in the brief" },
      { skill: "Google Ads / paid search", level: "Must have", why: "Needed for paid acquisition" },
      { skill: "Campaign planning", level: "Must have", why: "You asked for someone who can plan, not only execute" },
      { skill: "Analytics (GA4 or similar)", level: "Must have", why: "Results should be measurable" },
      { skill: "Copywriting", level: "Good to have", why: "Helps landing pages and ads" },
    ],
    [
      { type: "Practical", q: "Organic traffic is up but leads are flat. What do you look at first?", checks: "Intent, landing pages and conversion paths" },
      { type: "Experience", q: "Describe a paid campaign you would be comfortable sharing the structure of.", checks: "Audience, budget and a test plan" },
      { type: "Situation", q: "The budget is cut mid-quarter. What do you keep?", checks: "Prioritises proven channels" },
    ],
    "Created the request for Digital Marketer, Delhi",
  ),
  "acc-surat": pack(
    "I need an accountant for my trading shop in Surat. Must know Tally and GST returns. Budget around ₹25k a month.",
    ["Tally Prime", "GSTR-1 and 3B", "Bank reconciliation", "Excel"],
    "Found 24 people. 16 via Crustdata and 8 from uploaded resumes. 8 match the must-have skills. Ranked list is in the Candidates tab.",
    "Checked the top 5 with Olostep. 3 claims verified for Priya Desai. One claim from Vikram Joshi looks false, I marked it so you can ask him.",
    "Next step needs you. Should I send the GST work test to the top 5 candidates? Nothing goes out until you approve.",
    [
      { skill: "Tally Prime: vouchers, ledgers, day book", level: "Must have", why: "You said they must know Tally" },
      { skill: "GST returns: GSTR-1 and GSTR-3B", level: "Must have", why: "Monthly filing for a trading firm" },
      { skill: "Bank reconciliation", level: "Must have", why: "Common task in small trading shops" },
      { skill: "Excel: pivot tables, lookups", level: "Must have", why: "Needed for reports to the owner" },
      { skill: "E-way bills", level: "Good to have", why: "Useful when goods move between cities" },
      { skill: "TDS basics", level: "Good to have", why: "Helps with vendor payments" },
    ],
    [
      { type: "Practical", q: "A supplier invoice has the wrong GSTIN. What do you do before filing GSTR-1?", checks: "Knows how to handle invoice errors and credit notes" },
      { type: "Experience", q: "Which version of Tally have you used, and for how many companies at a time?", checks: "Confirms the Tally claim with detail" },
      { type: "Practical", q: "The bank balance and Tally balance differ by ₹4,200. Walk me through how you find it.", checks: "Bank reconciliation thinking" },
      { type: "Situation", q: "The owner needs the monthly sales report by 10 am and the data is messy. What do you do first?", checks: "Prioritising and Excel comfort" },
    ],
    "Created the request for Accountant, Surat",
  ),
};

export const CHAT_SCRIPT = WORKSPACES["ai-blr"].chat;
export const SKILLS = WORKSPACES["ai-blr"].skills;
export const QUESTIONS = WORKSPACES["ai-blr"].questions;
export const ACTIVITY = WORKSPACES["ai-blr"].activity;

export function workspaceFor(openingId: string) {
  const packFor = WORKSPACES[openingId] ?? WORKSPACES["ai-blr"];
  return {
    openingId,
    request: packFor.request,
    chat: packFor.chat,
    skills: packFor.skills,
    candidates: candidatesForJob(WORKSPACES[openingId] ? openingId : "ai-blr"),
    questions: packFor.questions,
    activity: packFor.activity,
  };
}
