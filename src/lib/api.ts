/**
 * RiseCrew API client.
 *
 * Every screen reads data through these functions. Today they return mock data
 * from /lib/mock with a small delay so loading states are visible. When the
 * FastAPI backend is ready, set NEXT_PUBLIC_API_URL and each function will call
 * the matching endpoint instead. Function names and return types stay the same.
 */
import * as mock from "./mock";
import { inferOpening, testPackFor } from "./hire/templates";
import type {
  ActivityItem,
  BoardStage,
  Candidate,
  ChatMessage,
  GradeResult,
  OfficeDesk,
  Opening,
  RecentRun,
  ScreeningQuestion,
  SkillItem,
  WorkTask,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const MOCK_DELAY = 550;

const wait = (ms = MOCK_DELAY) => new Promise((r) => setTimeout(r, ms));

/* Backend reachability.
 * NEXT_PUBLIC_API_URL can be set while the FastAPI server is asleep or not
 * started. Rather than surfacing "NetworkError" to a judge, the first call
 * probes /health once per page load. If it does not answer, every screen
 * quietly falls back to the same demo data used when the URL is empty.
 */
let apiOffline = false;
let probe: Promise<boolean> | null = null;

export function markApiOffline() {
  if (!API_URL || apiOffline) return;
  apiOffline = true;
  if (typeof window !== "undefined") {
    console.warn("RiseCrew backend is not reachable. Showing demo data.");
    window.dispatchEvent(new Event("rc-api-offline"));
  }
}

export function isNetworkError(err: unknown) {
  return err instanceof TypeError || (err instanceof DOMException && (err.name === "AbortError" || err.name === "TimeoutError"));
}

/** True when the backend is configured and answered the health probe. */
export function apiReachable(): Promise<boolean> {
  if (!API_URL || apiOffline) return Promise.resolve(false);
  if (typeof window === "undefined") return Promise.resolve(true);
  if (!probe) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 5000);
    probe = fetch(`${API_URL}/health`, { signal: ctrl.signal })
      .then((r) => r.ok)
      .catch(() => false)
      .then((ok) => {
        clearTimeout(timer);
        if (!ok) markApiOffline();
        return ok;
      });
  }
  return probe;
}

async function request<T>(path: string, fallback: () => T, init?: RequestInit): Promise<T> {
  if (!(await apiReachable())) {
    await wait(API_URL ? 0 : MOCK_DELAY);
    return structuredClone(fallback());
  }
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    });
  } catch (err) {
    if (!isNetworkError(err)) throw err;
    markApiOffline();
    return structuredClone(fallback());
  }
  if (!res.ok) throw new Error(`API ${path} failed with ${res.status}`);
  return (await res.json()) as T;
}

const post = (body: unknown): RequestInit => ({ method: "POST", body: JSON.stringify(body) });

/** Map a free-text hire request to a labelled demo opening when the API is offline. */
export function mockRunId(prompt: string): string {
  return inferOpening(prompt);
}

/* Home */
export const getRecentRuns = () => request<RecentRun[]>("/runs/recent", () => mock.RECENT_RUNS);
export const startRun = (prompt: string) =>
  request<{ runId: string }>("/runs", () => ({ runId: mockRunId(prompt) }), post({ prompt }));

/* Openings */
export const getOpenings = () => request<Opening[]>("/openings", () => mock.OPENINGS);
export const createOpening = (input: Pick<Opening, "title" | "location" | "salary">) =>
  request<Opening>(
    "/openings",
    () => ({
      ...mock.OPENINGS[0],
      ...input,
      id: `new-${Date.now()}`,
      status: "draft",
      candidates: 0,
      verified: 0,
      updated: "Just now",
    }),
    post(input),
  );

/* Hiring workspace */
export interface WorkspaceData {
  openingId: string;
  request: string;
  chat: ChatMessage[];
  skills: SkillItem[];
  candidates: Candidate[];
  questions: ScreeningQuestion[];
  activity: ActivityItem[];
  /** Live backend only */
  pendingApproval?: { type?: string } | null;
  graphStatus?: string;
  title?: string;
  location?: string;
  salary?: string;
}
export const getWorkspace = (openingId: string) =>
  request<WorkspaceData>(`/workspace/${openingId}`, () => mock.workspaceFor(openingId));
export type ApprovalDecision = "approve" | "reject";
export const decideApproval = (openingId: string, decision: ApprovalDecision, note?: string) =>
  request<{ ok: true }>(`/workspace/${openingId}/approval`, () => ({ ok: true }), post({ decision, note }));

/* Work test */
export const formatWorkTest = (raw: string, openingId = "ai-blr") =>
  request<WorkTask>("/work-test/format", () => testPackFor(openingId).task, post({ raw, openingId }));
export const getSubmission = () => request<typeof mock.SUBMISSION>("/work-test/submission", () => mock.SUBMISSION);
export const gradeSubmission = (candidateId: string) =>
  request<GradeResult>("/work-test/grade", () => mock.GRADE, post({ candidateId }));

/* Hiring board */
export const getBoard = () => request<Candidate[]>("/board", () => mock.CANDIDATES);
export const moveCandidate = (candidateId: string, stage: BoardStage) =>
  request<{ ok: true }>("/board/move", () => ({ ok: true }), post({ candidateId, stage }));

export interface EmailPreview {
  to: string;
  subject: string;
  body: string;
  kind: string;
  sent: boolean;
  token?: string | null;
  candidateId?: string | null;
}

export interface CompanyProfile {
  name: string;
  logo: string;
  address: string;
  hrName: string;
}

export const sendWorkTests = (body: {
  role: string;
  task: WorkTask;
  candidates: { id: string; name: string; email?: string }[];
  jobId?: string;
  hours?: number;
}) =>
  request<{ previews: EmailPreview[]; deadlineAt: string }>(
    "/hiring/tests/send",
    () => ({ previews: [], deadlineAt: new Date().toISOString() }),
    post(body),
  );

export const fetchPublicTest = (token: string) =>
  request<Record<string, unknown>>(`/public/tests/${token}`, () => {
    throw new Error("demo");
  });

export const submitPublicTest = (token: string, body: { repoUrl: string; docName: string; docText: string }) =>
  request<{ ok: true; status: string }>(`/public/tests/${token}/submit`, () => ({ ok: true, status: "submitted" }), post(body));

export const reviewSubmission = (body: { candidateId?: string; token?: string }) =>
  request<Record<string, unknown>>("/hiring/review", () => {
    throw new Error("demo");
  }, post(body));

export const scheduleRoundApi = (body: {
  candidateId: string;
  kind: "technical" | "hr";
  date: string;
  time: string;
  meetUrl: string;
  name: string;
  role: string;
  email?: string;
}) => request<{ preview: EmailPreview; round: Record<string, unknown> }>("/hiring/rounds", () => {
  throw new Error("demo");
}, post(body));

export const markRoundApi = (body: { candidateId: string; kind: "technical" | "hr"; result: "pass" | "fail"; note: string }) =>
  request<Record<string, unknown>>("/hiring/rounds/result", () => ({ ok: true }), post(body));

export const sendOfferApi = (body: { candidateId: string; name: string; email?: string; role: string; letter: string }) =>
  request<{ preview: EmailPreview }>("/hiring/offer/send", () => {
    throw new Error("demo");
  }, post(body));

export const markJoinedApi = (candidateId: string) =>
  request<{ ok: true }>("/hiring/joined", () => ({ ok: true }), post({ candidateId }));

export const saveCompanyApi = (body: CompanyProfile) => request<CompanyProfile>("/company", () => body, { method: "PUT", body: JSON.stringify(body) });

export const saveContactApi = (id: string, body: { email?: string; whatsapp?: string; github?: string; linkedin?: string; cv?: string }) =>
  request<Candidate>(`/candidates/${id}/contact`, () => {
    throw new Error("demo");
  }, post(body));

export interface HiringInbox {
  company: CompanyProfile;
  assignments: {
    token: string;
    candidateId: string;
    name: string;
    role: string;
    status: string;
    deadlineAt?: string;
    reminderAt?: string | null;
    reminderLabel?: string;
    overdue?: boolean;
    repoUrl?: string;
    docName?: string;
    review?: import("./types").ProjectReview | null;
    task?: WorkTask;
  }[];
  rounds: {
    id: string;
    candidateId: string;
    kind: "technical" | "hr";
    whenText: string;
    meetUrl: string;
    result?: "pass" | "fail" | null;
    note?: string;
  }[];
  notices: { id: string; title: string; body: string; href: string; at: string }[];
}

export const getInbox = () =>
  request<HiringInbox>("/hiring/inbox", () => ({
    company: { name: "Demo Co.", logo: "", address: "", hrName: "" },
    assignments: [],
    rounds: [],
    notices: [],
  }));

/* Candidate profile */
export const getCandidate = (id: string) =>
  request<Candidate | null>(`/candidates/${id}`, () => mock.getCandidate(id) ?? null);

/* AI Office */
export const getOffice = () =>
  request<{ desks: OfficeDesk[]; evalSample: typeof mock.EVAL_SAMPLE }>("/office", () => ({
    desks: mock.DESKS,
    evalSample: mock.EVAL_SAMPLE,
  }));

/* Live vs mock */
export const isLiveApi = () => Boolean(API_URL) && !apiOffline;
export const eventsStreamUrl = (jobId?: string) =>
  isLiveApi() ? `${API_URL}/events/stream${jobId ? `?jobId=${encodeURIComponent(jobId)}` : ""}` : null;

/* Student (Rise)
 * PDF and DOCX reading still happens in the browser. When NEXT_PUBLIC_API_URL
 * is set, match and rewrite go to the backend (Gemini, with an offline fallback).
 * Without it, the local rule-based engine in /lib/student is used and the
 * resume never leaves the device.
 */
export interface StudentSkillResult {
  skillId: string;
  name: string;
  importance: "must" | "nice";
  status: "matched" | "unclear" | "missing";
  reason: string;
  evidence?: string | null;
}
export interface StudentMatchResult {
  match: number;
  results: StudentSkillResult[];
  source: "live" | "demo";
}
export interface StudentRewriteResult {
  match: number;
  afterText: string;
  added: string[];
  source: "live" | "demo";
}
export const matchResume = (resumeText: string, jobText: string) =>
  request<StudentMatchResult>("/student/match", () => {
    throw new Error("Student match is handled locally when the API is not set");
  }, post({ resumeText, jobText }));
export const rewriteResume = (
  resumeText: string,
  jobText: string,
  confirmed: { skillId: string; proof?: string }[],
) =>
  request<StudentRewriteResult>("/student/rewrite", () => {
    throw new Error("Student rewrite is handled locally when the API is not set");
  }, post({ resumeText, jobText, confirmed }));

// Start the reachability probe early so sync isLiveApi() checks settle fast.
if (typeof window !== "undefined") void apiReachable();
