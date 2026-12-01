import type { AgentId, BoardStage, Candidate, ChatStep, GradeResult, ScreeningQuestion, SkillItem, WorkTask } from "../types";

export type Actor = AgentId | "owner";

export type Phase =
  | "planning"
  | "plan-review"
  | "plan-rejected"
  | "searching"
  | "verifying"
  | "shortlist"
  | "test-notes"
  | "test-formatting"
  | "test-ready"
  | "test-out"
  | "graded"
  | "board"
  | "interview"
  | "offer-review"
  | "offer-drafting"
  | "done";

export interface RunEvent {
  id: string;
  by: Actor;
  text: string;
  at: number;
  tool?: string;
}

export interface RunMessage {
  id: string;
  from: Actor;
  text: string;
  at: number;
  steps?: ChatStep[];
  chips?: string[];
}

export interface Verification {
  verified: number;
  total: number;
  flag?: string;
  badge: string;
}

export type RecipientStatus = "sent" | "submitted" | "grading" | "graded";

export interface Recipient {
  id: string;
  status: RecipientStatus;
  sentAt: number;
  submittedAt?: number;
  timeTaken?: string;
  note?: string;
  files?: string[];
  grade?: GradeResult;
  review?: import("../types").ProjectReview;
  gradedAt?: number;
}

export interface OfferDraft {
  candidateId: string;
  salary: string;
  start: string;
  approvedAt?: number;
  letter?: string;
  sentAt?: number;
}

export interface CompanyProfile {
  name: string;
  logo: string;
  address: string;
  hrName: string;
}

export interface ContactInfo {
  email?: string;
  whatsapp?: string;
  github?: string;
  linkedin?: string;
  cv?: string;
}

export interface Assignment {
  token: string;
  candidateId: string;
  runId?: string;
  name: string;
  email?: string;
  role: string;
  taskTitle: string;
  taskBody: string;
  deadlineAt: number;
  sentAt: number;
  reminderAt?: number;
  status: "sent" | "submitted" | "reviewed";
  repoUrl?: string;
  docName?: string;
  docText?: string;
  review?: import("../types").ProjectReview;
}

export interface RoundMark {
  id: string;
  kind: "technical" | "hr";
  date: string;
  time: string;
  meet: string;
  result?: "pass" | "fail";
  note?: string;
  at: number;
}

export interface Notice {
  id: string;
  title: string;
  body: string;
  href: string;
  at: number;
}

export interface EmailDraft {
  to: string;
  subject: string;
  body: string;
  kind: "test" | "reminder" | "round" | "offer";
  sent: boolean;
  token?: string;
  candidateId?: string;
}

export interface Nudge {
  id: string;
  text: string;
  href: string;
}

export type AutoKind = "plan" | "search" | "test" | "offer";

export interface HireRun {
  id: string;
  openingId: string;
  role: string;
  title: string;
  request: string;
  location: string;
  pay: string;
  createdAt: number;
  updatedAt: number;
  /** Run id on the FastAPI backend when NEXT_PUBLIC_API_URL is set. */
  backendId?: string;
  /** Captain's own plan from the backend LLM, shown instead of the default steps. */
  /** Waiting on the live backend search (Crustdata + Olostep). */
  liveWait?: boolean;
  livePlan?: { summary: string; steps: ChatStep[] };
  phase: Phase;
  /** Finished runs that ship with the demo. Read only. */
  seed?: { status: string; result: string };
  plan: ChatStep[];
  messages: RunMessage[];
  events: RunEvent[];
  skills: SkillItem[];
  skillsReady: boolean;
  questions: ScreeningQuestion[];
  candidates: Candidate[];
  found: number;
  verify: Record<string, Verification>;
  test: { notes: string; task?: WorkTask; picked: string[]; recipients: Recipient[]; sentAt?: number };
  interviewId?: string;
  offer?: OfferDraft;
  auto?: { kind: AutoKind; idx: number; nextAt: number };
}

export interface Move {
  from: BoardStage | null;
  to: BoardStage;
  by: Actor;
  reason: string;
  at: number;
  runId?: string;
}

export interface BoardEntry {
  stage: BoardStage;
  moves: Move[];
  badges?: string[];
}

export interface HireState {
  v: 12;
  runs: HireRun[];
  activeId: string | null;
  board: Record<string, BoardEntry>;
  company: CompanyProfile;
  contacts: Record<string, ContactInfo>;
  assignments: Record<string, Assignment>;
  rounds: Record<string, RoundMark[]>;
  notices: Notice[];
  nudge: Nudge | null;
  preview: EmailDraft[] | null;
}
