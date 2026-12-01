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

async function request<T>(path: string, fallback: () => T, init?: RequestInit): Promise<T> {
  if (!API_URL) {
    await wait();
    return structuredClone(fallback());
  }
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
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
export const isLiveApi = () => Boolean(API_URL);
export const eventsStreamUrl = (jobId?: string) =>
  API_URL ? `${API_URL}/events/stream${jobId ? `?jobId=${encodeURIComponent(jobId)}` : ""}` : null;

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
