export type AgentId = "captain" | "scout" | "proof" | "rise";
export type AgentMood = "idle" | "thinking" | "working" | "happy";

export type ReasonKind = "plus" | "minus" | "info";
export interface Reason {
  kind: ReasonKind;
  text: string;
}

export type OpeningStatus = "active" | "draft" | "paused" | "closed";
export interface Opening {
  id: string;
  title: string;
  location: string;
  type: string;
  salary: string;
  status: OpeningStatus;
  candidates: number;
  verified: number;
  updated: string;
  tone: "scout" | "proof" | "rise" | "captain";
  skills: string[];
}

export type BoardStage =
  | "sourced"
  | "worktest"
  | "test-sent"
  | "submitted"
  | "verified"
  | "ai-reviewed"
  | "interview"
  | "technical"
  | "hr"
  | "offer"
  | "joined";

export type BoardColumnId = "sourced" | "test-sent" | "submitted" | "ai-reviewed" | "technical" | "hr" | "offer" | "joined";
export type ClaimStatus = "verified" | "unclear" | "false";

export interface Claim {
  claim: string;
  evidence: string;
  status: ClaimStatus;
}

export interface Evidence {
  url: string;
  title: string;
  facts: string[];
  checked: string;
}

export interface TimelineItem {
  agent: AgentId | "owner";
  text: string;
  time: string;
}

export interface Candidate {
  id: string;
  name: string;
  initials: string;
  city: string;
  headline: string;
  experience: string;
  match: number;
  blindScore: number;
  stage: BoardStage;
  source: "Crustdata" | "Resume upload" | "RiseCrew";
  badges: string[];
  skills: string[];
  why: Reason[];
  claims: Claim[];
  evidence: Evidence[];
  workTest?: { score: number; status: "passed" | "pending" | "review"; submitted: string };
  timeline: TimelineItem[];
  hue: number;
  /** Public profile links. LinkedIn is the Crustdata URL when that search returned one. */
  github?: string;
  linkedin?: string;
  cv?: string;
  email?: string;
  whatsapp?: string;
}

export interface InterviewQuestion {
  q: string;
  why: string;
}

/** Proof's read of a submitted repo and write-up. */
export interface ProjectReview {
  score: number;
  right: string[];
  missing: string[];
  issues: string[];
  questions: InterviewQuestion[];
  summary: string;
  source?: "live" | "demo";
}

export interface ChatStep {
  label: string;
  agent: AgentId;
}

export interface ChatMessage {
  id: string;
  from: AgentId | "owner";
  text: string;
  steps?: ChatStep[];
  chips?: string[];
  /** ms to wait (thinking time) before this message appears */
  think: number;
}

export interface SkillItem {
  skill: string;
  level: "Must have" | "Good to have";
  why: string;
}

export interface ScreeningQuestion {
  q: string;
  checks: string;
  type: "Practical" | "Experience" | "Situation";
}

export interface ActivityItem {
  id: string;
  agent: AgentId | "owner";
  text: string;
  time: string;
  tool?: string;
}

export interface RecentRun {
  id: string;
  title: string;
  status: "Needs approval" | "Running" | "Done";
  agent: AgentId;
  time: string;
}

export interface WorkTask {
  title: string;
  goal: string;
  steps: string[];
  deliverable: string;
  time: string;
  rubric: { item: string; weight: number }[];
}

export interface GradeResult {
  score: number;
  checks: { ok: boolean | "warn"; text: string }[];
  reasons: Reason[];
}

export interface OfficeDesk {
  agent: AgentId;
  /** Plain language "now doing" line. */
  task: string;
  progress: number;
  mood: AgentMood;
  tool: string;
  step: number;
  steps: number;
  stepLabel: string;
  lastResult: string;
  action?: { label: string; href: string };
}
