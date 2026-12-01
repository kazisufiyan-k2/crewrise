import type { ActivityItem, OfficeDesk } from "../types";

export const DESKS: OfficeDesk[] = [
  {
    agent: "captain",
    task: "Waiting for your approval to send the retrieval work test to the shortlisted AI engineers.",
    progress: 80,
    mood: "idle",
    tool: "LangGraph",
    step: 4,
    steps: 5,
    stepLabel: "Owner approval",
    lastResult: "The shortlist of 4 is ready. The plan has 5 steps.",
    action: { label: "Review and approve", href: "/app/workspace/ai-blr" },
  },
  {
    agent: "scout",
    task: "Writing screening questions for the Frontend Developer opening.",
    progress: 50,
    mood: "working",
    tool: "Gemini",
    step: 2,
    steps: 4,
    stepLabel: "Screening questions",
    lastResult: "Found 3 new React profiles open to remote work.",
    action: { label: "Open workspace", href: "/app/workspace/fe-remote" },
  },
  {
    agent: "proof",
    task: "Checking Isha Menon's Figma file against the claims on her resume.",
    progress: 33,
    mood: "thinking",
    tool: "Olostep",
    step: 1,
    steps: 3,
    stepLabel: "Reading work samples",
    lastResult: "Opened portfolio.example.in/isha-menon/figma.",
    action: { label: "Open profile", href: "/app/candidates/isha-menon" },
  },
  {
    agent: "rise",
    task: "Building a learning plan for a student matching an AI engineer job post.",
    progress: 100,
    mood: "happy",
    tool: "Gemini",
    step: 4,
    steps: 4,
    stepLabel: "Learning plan ready",
    lastResult: "The sample resume match is ready, with a two-week plan.",
    action: { label: "Open student flow", href: "/app/student" },
  },
];

export const LIVE_FEED: Omit<ActivityItem, "id" | "time">[] = [
  { agent: "proof", text: "Opened portfolio.example.in/isha-menon/figma", tool: "Olostep" },
  { agent: "scout", text: "Drafted question 3 of 4 for Frontend Developer", tool: "Gemini" },
  { agent: "captain", text: "Checked limits: 5 of 20 work tests used today" },
  { agent: "rise", text: "Matched a resume with an AI engineer job post" },
  { agent: "proof", text: "Claim 'Shipped a RAG assistant' marked verified", tool: "Olostep" },
  { agent: "scout", text: "Found 3 new profiles open to remote work", tool: "Crustdata" },
  { agent: "captain", text: "Queued shortlist for owner approval" },
  { agent: "proof", text: "Blind score ready. Name, photo and college hidden" },
];

export const EVAL_SAMPLE = [
  { name: "Candidate A", agent: 86, manual: 84 },
  { name: "Candidate B", agent: 68, manual: 72 },
  { name: "Candidate C", agent: 81, manual: 79 },
  { name: "Candidate D", agent: 91, manual: 88 },
  { name: "Candidate E", agent: 59, manual: 70 },
  { name: "Candidate F", agent: 77, manual: 75 },
];

export const TODAY_LIMITS = [
  { k: "Work tests", v: 5, max: 20 },
  { k: "Olostep pages", v: 9, max: 100 },
  { k: "Crustdata searches", v: 3, max: 50 },
  { k: "Messages", v: 0, max: 30 },
];
