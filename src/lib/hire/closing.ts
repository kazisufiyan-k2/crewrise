import {
  isLiveApi,
  markJoinedApi,
  markRoundApi,
  reviewSubmission,
  saveCompanyApi,
  saveContactApi,
  scheduleRoundApi,
  sendOfferApi,
  submitPublicTest,
  getInbox,
  type HiringInbox,
} from "../api";
import type { ProjectReview } from "../types";
import { PASS_MARK } from "./templates";
import { offerEmail, offerLetter, roundEmail } from "./letters";
import { readPublicRepo, reviewLocal } from "./review-local";
import { columnRank } from "./stages";
import { applyState, candidateById, defaultCompany, findRun, getState, logMove, updateRun } from "./store";
import type { Assignment, CompanyProfile, ContactInfo, EmailDraft, HireState, RoundMark } from "./types";

const uid = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
const first = (name: string) => name.split(" ")[0];

export function assignmentFor(candidateId: string, s: HireState = getState()): Assignment | undefined {
  return Object.values(s.assignments)
    .filter((a) => a.candidateId === candidateId)
    .sort((a, b) => b.sentAt - a.sentAt)[0];
}

export function assignmentByToken(token: string, s: HireState = getState()): Assignment | undefined {
  return s.assignments[token];
}

function nudge(s: HireState, text: string, href: string): HireState {
  return { ...s, nudge: { id: uid("g"), text, href } };
}

function notice(s: HireState, title: string, body: string, href: string): HireState {
  return {
    ...s,
    notices: [{ id: uid("n"), title, body, href, at: Date.now() }, ...s.notices].slice(0, 30),
  };
}

export function dismissNudge() {
  applyState((s) => ({ ...s, nudge: null }));
}

export function dismissPreview() {
  applyState((s) => ({ ...s, preview: null }));
}

export function saveCompany(company: CompanyProfile) {
  applyState((s) => ({ ...s, company }));
  if (isLiveApi()) saveCompanyApi(company).catch(() => {});
}

export function saveContact(candidateId: string, patch: ContactInfo) {
  applyState((s) => ({ ...s, contacts: { ...s.contacts, [candidateId]: { ...s.contacts[candidateId], ...patch } } }));
  if (isLiveApi()) saveContactApi(candidateId, patch).catch(() => {});
}

export function submitWork(token: string, input: { repoUrl: string; docName: string; docText: string }) {
  const now = Date.now();
  applyState((s) => {
    const a = s.assignments[token];
    if (!a) return s;
    const nextA: Assignment = { ...a, status: "submitted", repoUrl: input.repoUrl.trim(), docName: input.docName, docText: input.docText };
    let next: HireState = {
      ...s,
      assignments: { ...s.assignments, [token]: nextA },
    };
    next = logMove(next, a.candidateId, "submitted", "owner", "Submitted the work test", now, a.runId);
    if (a.runId) {
      next = updateRun(a.runId, (r) => ({
        ...r,
        test: {
          ...r.test,
          recipients: r.test.recipients.map((y) => (y.id === a.candidateId ? { ...y, status: "submitted", submittedAt: now, files: input.docName ? [input.docName] : y.files, note: input.docText.slice(0, 280) } : y)),
        },
        events: [...r.events, { id: uid("e"), by: "owner", text: `${a.name} submitted the work test`, at: now }],
      }), next);
    }
    const href = a.runId ? `/app/board?run=${a.runId}` : "/app/board";
    next = notice(next, `${a.name} submitted the work test`, "Run Proof's review on the Hiring Board.", href);
    next = nudge(next, `${first(a.name)} submitted the test. Run the AI review.`, href);
    return next;
  });
  if (isLiveApi()) {
    submitPublicTest(token, { repoUrl: input.repoUrl, docName: input.docName, docText: input.docText }).catch(() => {});
  }
}

function applyReview(s: HireState, a: Assignment, review: ProjectReview): HireState {
  const now = Date.now();
  const passed = review.score >= PASS_MARK;
  let next: HireState = {
    ...s,
    assignments: { ...s.assignments, [a.token]: { ...a, status: "reviewed", review } },
  };
  next = logMove(next, a.candidateId, "ai-reviewed", "proof", `AI review ${review.score}%`, now, a.runId, [
    passed ? `Test passed ${review.score}%` : `Needs review ${review.score}%`,
  ]);
  if (a.runId) {
    next = updateRun(
      a.runId,
      (r) => ({
        ...r,
        phase: passed ? "board" : r.phase,
        test: {
          ...r.test,
          recipients: r.test.recipients.map((y) =>
            y.id === a.candidateId
              ? {
                  ...y,
                  status: "graded",
                  review,
                  gradedAt: now,
                  grade: {
                    score: review.score,
                    checks: [
                      ...review.right.map((text) => ({ ok: true as const, text })),
                      ...review.missing.map((text) => ({ ok: "warn" as const, text })),
                    ],
                    reasons: [
                      ...review.right.map((text) => ({ kind: "plus" as const, text })),
                      ...review.missing.map((text) => ({ kind: "minus" as const, text })),
                      ...review.issues.map((text) => ({ kind: "info" as const, text })),
                    ],
                  },
                }
              : y,
          ),
        },
        events: [...r.events, { id: uid("e"), by: "proof" as const, text: `Reviewed ${a.name}: ${review.score}%`, at: now, tool: "GitHub" }],
      }),
      next,
    );
  }
  const href = a.runId ? `/app/board?run=${a.runId}` : "/app/board";
  const line = passed
    ? `${first(a.name)} passed the test, schedule the Technical round`
    : `${first(a.name)} scored ${review.score}%. Read Proof's notes before you schedule a round.`;
  next = notice(next, `Proof reviewed ${a.name}`, review.summary, href);
  return nudge(next, line, href);
}

export async function runReview(candidateId: string) {
  const current = assignmentFor(candidateId);
  if (!current) return;
  let review: ProjectReview | null = null;
  if (isLiveApi()) {
    try {
      const row = (await reviewSubmission({ candidateId, token: current.token })) as { review?: ProjectReview };
      review = row.review ?? null;
    } catch {
      review = null;
    }
  }
  if (!review) {
    const repo = current.repoUrl ? await readPublicRepo(current.repoUrl) : null;
    const run = current.runId ? findRun(getState(), current.runId) : undefined;
    review = reviewLocal({
      taskTitle: current.taskTitle,
      rubric: (run?.test.task?.rubric ?? []).map((r) => r.item),
      docText: current.docText ?? "",
      repoUrl: current.repoUrl ?? "",
      repo,
    });
  }
  applyState((s) => {
    const a = s.assignments[current.token] ?? assignmentFor(candidateId, s);
    if (!a) return s;
    return applyReview(s, a, review as ProjectReview);
  });
}

export async function scheduleRound(input: {
  candidateId: string;
  kind: "technical" | "hr";
  date: string;
  time: string;
  meet: string;
  email?: string;
}) {
  const c = candidateById(input.candidateId);
  const s0 = getState();
  const run = s0.runs.find((r) => r.candidates.some((x) => x.id === input.candidateId) || r.test.recipients.some((x) => x.id === input.candidateId));
  const role = run?.role ?? "the role";
  const name = c?.name ?? "Candidate";
  let draft: EmailDraft | null = null;
  if (isLiveApi()) {
    try {
      const res = await scheduleRoundApi({
        candidateId: input.candidateId,
        kind: input.kind,
        date: input.date,
        time: input.time,
        meetUrl: input.meet,
        name,
        role,
        email: input.email,
      });
      draft = { ...res.preview, kind: "round", sent: res.preview.sent, candidateId: input.candidateId, token: res.preview.token || undefined };
    } catch {
      draft = null;
    }
  }
  const mail = roundEmail({ company: s0.company, name, role, kind: input.kind, when: `${input.date} at ${input.time} IST`, meet: input.meet });
  const preview: EmailDraft = draft ?? {
    ...mail,
    to: input.email || "(no email yet — add a contact on the profile)",
    kind: "round",
    sent: false,
    candidateId: input.candidateId,
  };
  const stage = input.kind === "technical" ? "technical" : "hr";
  const label = input.kind === "technical" ? "Technical round" : "HR round";
  applyState((s) => {
    const mark: RoundMark = { id: uid("rd"), kind: input.kind, date: input.date, time: input.time, meet: input.meet, at: Date.now() };
    const list = [...(s.rounds[input.candidateId] ?? []).filter((r) => r.kind !== input.kind), mark];
    let next: HireState = { ...s, rounds: { ...s.rounds, [input.candidateId]: list }, preview: [preview] };
    next = logMove(next, input.candidateId, stage, "owner", `${label} scheduled · ${input.date} ${input.time}`, Date.now(), run?.id);
    if (run) {
      next = updateRun(run.id, (r) => ({
        ...r,
        phase: "interview",
        interviewId: input.candidateId,
        events: [...r.events, { id: uid("e"), by: "owner" as const, text: `Scheduled ${name}'s ${label.toLowerCase()}`, at: Date.now() }],
      }), next);
    }
    return nudge(next, `${label} for ${first(name)} is on ${input.date} at ${input.time}. The email preview is ready.`, run ? `/app/board?run=${run.id}` : "/app/board");
  });
}

export async function markRound(candidateId: string, kind: "technical" | "hr", result: "pass" | "fail", note: string) {
  if (isLiveApi()) markRoundApi({ candidateId, kind, result, note }).catch(() => {});
  const c = candidateById(candidateId);
  const name = c?.name ?? "They";
  applyState((s) => {
    const list = (s.rounds[candidateId] ?? []).map((r) => (r.kind === kind ? { ...r, result, note } : r));
    let next: HireState = { ...s, rounds: { ...s.rounds, [candidateId]: list } };
    const run = s.runs.find((r) => r.id === s.activeId) ?? s.runs.find((r) => r.candidates.some((x) => x.id === candidateId));
    const label = kind === "technical" ? "Technical round" : "HR round";
    if (run) {
      next = updateRun(run.id, (r) => ({
        ...r,
        interviewId: candidateId,
        phase: kind === "hr" && result === "pass" ? "interview" : r.phase,
        events: [...r.events, { id: uid("e"), by: "owner" as const, text: `${label} ${result} for ${name}${note ? `: ${note}` : ""}`, at: Date.now() }],
      }), next);
    }
    const href = run ? `/app/board?run=${run.id}` : "/app/board";
    const text =
      result === "fail"
        ? `${first(name)} did not pass the ${label.toLowerCase()}.`
        : kind === "technical"
          ? `${first(name)} passed the technical round, schedule the HR round`
          : `${first(name)} passed the HR round. Read Captain's summary, then send the offer.`;
    return nudge(next, text, kind === "hr" && result === "pass" && run ? `/app/offer?run=${run.id}` : href);
  });
}

export function captainSummary(candidateId: string, s: HireState = getState()) {
  const c = candidateById(candidateId);
  const run = s.runs.find((r) => r.offer?.candidateId === candidateId || r.test.recipients.some((x) => x.id === candidateId) || r.candidates.some((x) => x.id === candidateId));
  const recips = run?.test.recipients ?? [];
  const scoreOf = (id: string) => {
    const row = recips.find((x) => x.id === id);
    return row?.review?.score ?? row?.grade?.score ?? assignmentFor(id, s)?.review?.score ?? 0;
  };
  const ranked = (recips.length ? recips.map((r) => r.id) : [candidateId]).sort((a, b) => scoreOf(b) - scoreOf(a));
  const rank = Math.max(1, ranked.indexOf(candidateId) + 1);
  const score = scoreOf(candidateId);
  const marks = s.rounds[candidateId] ?? [];
  const tech = marks.find((r) => r.kind === "technical");
  const hr = marks.find((r) => r.kind === "hr");
  const ready = score >= PASS_MARK && tech?.result === "pass" && hr?.result === "pass";
  const name = c?.name ?? "This candidate";
  return {
    name,
    rank,
    total: ranked.length,
    score,
    tech: tech?.note || (tech ? "No note" : "Not held"),
    hr: hr?.note || (hr ? "No note" : "Not held"),
    recommendation: ready ? "Offer" : "Wait",
    text: ready
      ? `${name} is rank ${rank} of ${ranked.length} on the work test (${score}%). Technical: ${tech?.note || "passed"}. HR: ${hr?.note || "passed"}. I recommend an offer.`
      : `${name} is rank ${rank} of ${ranked.length}. Test score ${score}%. Technical: ${tech?.result ?? "not done"}. HR: ${hr?.result ?? "not done"}. I would wait before an offer.`,
  };
}

export async function sendOffer(runId: string) {
  const s0 = getState();
  const run = findRun(s0, runId);
  if (!run?.offer?.letter) return;
  const c = candidateById(run.offer.candidateId);
  const email = c ? (s0.contacts[c.id]?.email || c.email) : undefined;
  const company = s0.company ?? defaultCompany();
  const letter = offerLetter({
    company,
    name: c?.name ?? "Candidate",
    role: run.role,
    salary: run.offer.salary,
    start: run.offer.start,
  });
  const mail = offerEmail(company, letter);
  let preview: EmailDraft = { ...mail, to: email || "(no email yet — add a contact on the profile)", kind: "offer", sent: false, candidateId: run.offer.candidateId };
  if (isLiveApi() && c) {
    try {
      const res = await sendOfferApi({ candidateId: c.id, name: c.name, email, role: run.role, letter });
      preview = { ...res.preview, kind: "offer", sent: res.preview.sent, candidateId: c.id, token: res.preview.token || undefined };
    } catch {
      /* preview stays local */
    }
  }
  const now = Date.now();
  applyState((s) => {
    let next = updateRun(runId, (r) => ({
      ...r,
      offer: r.offer ? { ...r.offer, letter, sentAt: now } : r.offer,
      events: [...r.events, { id: uid("e"), by: "captain" as const, text: `Offer email prepared for ${c?.name ?? "the candidate"}`, at: now, tool: "Resend" }],
    }), s);
    if (c) next = logMove(next, c.id, "offer", "owner", "Offer email prepared", now, runId);
    next = { ...next, preview: [preview] };
    return nudge(next, `Offer for ${first(c?.name ?? "them")} is ready. Confirm when they have joined.`, `/app/offer?run=${runId}`);
  });
}

export async function confirmJoined(candidateId: string, runId?: string) {
  if (isLiveApi()) markJoinedApi(candidateId).catch(() => {});
  const c = candidateById(candidateId);
  applyState((s) => {
    let next = logMove(s, candidateId, "joined", "owner", "Confirmed they joined", Date.now(), runId);
    if (runId) {
      next = updateRun(runId, (r) => ({
        ...r,
        phase: "done",
        events: [...r.events, { id: uid("e"), by: "owner" as const, text: `${c?.name ?? "The candidate"} joined`, at: Date.now() }],
      }), next);
    }
    return nudge(next, `${first(c?.name ?? "They")} is marked Joined.`, "/app/board");
  });
}

function stageFromInbox(status: string): "test-sent" | "submitted" | "ai-reviewed" {
  if (status === "reviewed") return "ai-reviewed";
  if (status === "submitted") return "submitted";
  return "test-sent";
}

export async function pullInbox() {
  if (!isLiveApi()) return;
  let inbox: HiringInbox;
  try {
    inbox = await getInbox();
  } catch {
    return;
  }
  applyState((s) => mergeInbox(s, inbox));
}

function mergeInbox(s: HireState, inbox: HiringInbox): HireState {
  let next = s;
  if (inbox.company?.name) next = { ...next, company: inbox.company };
  const assignments = { ...next.assignments };
  for (const row of inbox.assignments) {
    const prev = Object.values(assignments).find((a) => a.token === row.token || a.candidateId === row.candidateId);
    const deadlineAt = row.deadlineAt ? Date.parse(row.deadlineAt) : prev?.deadlineAt ?? Date.now() + 48 * 60 * 60 * 1000;
    const reminderAt = row.reminderAt ? Date.parse(row.reminderAt) : prev?.reminderAt;
    assignments[row.token] = {
      token: row.token,
      candidateId: row.candidateId,
      runId: prev?.runId,
      name: row.name || prev?.name || "Candidate",
      email: prev?.email,
      role: row.role || prev?.role || "",
      taskTitle: row.task?.title || prev?.taskTitle || row.role,
      taskBody: prev?.taskBody || "",
      deadlineAt: Number.isNaN(deadlineAt) ? (prev?.deadlineAt ?? Date.now()) : deadlineAt,
      sentAt: prev?.sentAt ?? Date.now(),
      reminderAt: reminderAt && !Number.isNaN(reminderAt) ? reminderAt : prev?.reminderAt,
      status: (row.status as Assignment["status"]) || prev?.status || "sent",
      repoUrl: row.repoUrl || prev?.repoUrl,
      docName: row.docName || prev?.docName,
      docText: prev?.docText,
      review: row.review ?? prev?.review,
    };
    const target = stageFromInbox(row.status);
    const cur = next.board[row.candidateId]?.stage ?? candidateById(row.candidateId)?.stage ?? "sourced";
    if (columnRank(target) > columnRank(cur)) {
      next = logMove(next, row.candidateId, target, row.status === "reviewed" ? "proof" : "owner", row.status === "reviewed" ? `AI review ${row.review?.score ?? ""}%`.trim() : "Submitted the work test", Date.now());
    }
  }
  next = { ...next, assignments };
  const rounds = { ...next.rounds };
  for (const row of inbox.rounds) {
    const list = rounds[row.candidateId] ?? [];
    if (list.some((r) => r.id === row.id)) continue;
    const [date, time] = (row.whenText || "").split(" at ");
    rounds[row.candidateId] = [
      ...list.filter((r) => r.kind !== row.kind),
      { id: row.id, kind: row.kind, date: date || row.whenText, time: (time || "").replace(" IST", ""), meet: row.meetUrl, result: row.result ?? undefined, note: row.note, at: Date.now() },
    ];
  }
  next = { ...next, rounds };
  const known = new Set(next.notices.map((n) => n.id));
  const fresh = inbox.notices.filter((n) => !known.has(n.id));
  if (fresh.length) {
    next = {
      ...next,
      notices: [
        ...fresh.map((n) => ({ id: n.id, title: n.title, body: n.body, href: n.href || "/app/board", at: Date.parse(n.at) || Date.now() })),
        ...next.notices,
      ].slice(0, 30),
    };
    const top = fresh[0];
    if (!next.nudge) next = nudge(next, `${top.title}. ${top.body}`, top.href || "/app/board");
  }
  return next;
}
