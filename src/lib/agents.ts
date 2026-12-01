import type { AgentId } from "./types";

export interface AgentInfo {
  id: AgentId;
  name: string;
  role: string;
  short: string;
  description: string;
  does: string[];
  tools: string[];
  /** tailwind class helpers */
  text: string;
  bg: string;
  soft: string;
  ring: string;
  hex: string;
  /** short label for the status pill while the agent works */
  busy: string;
  img: { working: string; happy: string };
}

export const AGENTS: Record<AgentId, AgentInfo> = {
  captain: {
    id: "captain",
    name: "Captain",
    role: "Manager Agent",
    short: "Plans the hire and asks you before every big step.",
    description:
      "Captain reads your request, makes a plan, hands work to the crew and stops for your approval before anything important happens.",
    does: ["Breaks your request into steps", "Assigns work to Scout, Proof and Rise", "Asks you to approve every big step"],
    tools: ["LangGraph", "Gemini"],
    text: "text-captain",
    bg: "bg-captain",
    soft: "bg-captain-soft",
    ring: "ring-captain/20",
    hex: "#1f2a5c",
    busy: "Planning",
    img: { working: "/mascots/captain-working.png", happy: "/mascots/captain-happy.png" },
  },
  scout: {
    id: "scout",
    name: "Scout",
    role: "Recruiter Agent",
    short: "Turns your need into a checklist and finds people.",
    description:
      "Scout turns a plain request into a clear skills checklist, finds candidates from resumes and Crustdata, and writes screening questions and work tests.",
    does: ["Builds the skills checklist", "Finds candidates via Crustdata", "Writes screening questions and work tests"],
    tools: ["Crustdata", "Gemini"],
    text: "text-scout",
    bg: "bg-scout",
    soft: "bg-scout-soft",
    ring: "ring-scout/20",
    hex: "#7c5cf0",
    busy: "Searching",
    img: { working: "/mascots/scout-working.png", happy: "/mascots/scout-happy.png" },
  },
  proof: {
    id: "proof",
    name: "Proof",
    role: "Verifier Agent",
    short: "Checks every claim against real evidence.",
    description:
      "Proof checks portfolios and public work with Olostep, flags claims that do not hold up, gives a blind fair score and grades work tests.",
    does: ["Checks portfolios with Olostep", "Flags unclear or false claims", "Blind fair score and work test grading"],
    tools: ["Olostep", "Gemini"],
    text: "text-proof",
    bg: "bg-proof",
    soft: "bg-proof-soft",
    ring: "ring-proof/20",
    hex: "#f0801f",
    busy: "Checking claims",
    img: { working: "/mascots/proof-working.png", happy: "/mascots/proof-happy.png" },
  },
  rise: {
    id: "rise",
    name: "Rise",
    role: "Career Coach Agent",
    short: "Helps students match a job and grow.",
    description:
      "Rise helps students. It compares a resume with a job post, shows the match, lists missing skills and suggests a better resume and a learning plan.",
    does: ["Resume vs job match %", "Missing skills", "Better resume lines and a learning plan"],
    tools: ["Gemini"],
    text: "text-rise",
    bg: "bg-rise",
    soft: "bg-rise-soft",
    ring: "ring-rise/20",
    hex: "#22b07d",
    busy: "Matching",
    img: { working: "/mascots/rise-working.png", happy: "/mascots/rise-happy.png" },
  },
};

export const CREW: AgentId[] = ["captain", "scout", "proof", "rise"];
