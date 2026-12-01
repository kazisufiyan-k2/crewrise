import type { RecentRun } from "../types";

export const RECENT_RUNS: RecentRun[] = [
  { id: "ai-blr", title: "AI Engineer, Bengaluru", status: "Needs approval", agent: "captain", time: "8 min ago" },
  { id: "fe-remote", title: "Frontend Developer shortlist", status: "Running", agent: "scout", time: "25 min ago" },
  { id: "design-mum", title: "Verify Isha Menon's Figma work", status: "Done", agent: "proof", time: "1 h ago" },
  { id: "mkt-del", title: "Campaign work test, 3 candidates", status: "Done", agent: "proof", time: "Yesterday" },
  { id: "acc-surat", title: "Accountant, Surat", status: "Done", agent: "captain", time: "2 days ago" },
];

export const SUGGESTIONS = [
  {
    title: "Hire an AI engineer",
    text: "Must know Python, PyTorch and Hugging Face, in Bengaluru or remote",
    prompt: "I need an AI engineer in Bengaluru or remote. Must know Python, PyTorch and Hugging Face.",
    agent: "scout" as const,
  },
  {
    title: "Hire a designer",
    text: "UI/UX designer in Mumbai with a public Figma portfolio",
    prompt: "I need a UI/UX designer in Mumbai. Figma and a public portfolio are must-haves.",
    agent: "scout" as const,
  },
  {
    title: "Create a work test",
    text: "Turn my notes into a clear task for candidates",
    prompt: "",
    agent: "scout" as const,
  },
  {
    title: "Verify a candidate",
    text: "Check a portfolio link and resume claims",
    prompt: "",
    agent: "proof" as const,
  },
];
