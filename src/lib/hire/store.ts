/**
 * Hiring run store.
 *
 * One place that owns every hire the owner starts: the plan, the agents' steps,
 * the work test, board moves and the offer. Agent steps only run after an owner
 * action (send a request, approve a plan, send a test, approve an offer), and
 * each step is scheduled with a timestamp so a reload picks up where it left off.
 * State is kept in localStorage so the demo survives navigation and refresh.
 */
import { apiReachable, decideApproval, formatWorkTest, getWorkspace, isLiveApi, moveCandidate, sendWorkTests, startRun, type WorkspaceData } from "../api";
import { COMPANY } from "../mock/company";
import { CANDIDATES, CANDIDATES_BY_JOB, OPENINGS } from "../mock";
import { workspaceFor } from "../mock/workspace";
import type { BoardStage, Candidate, ChatStep } from "../types";
import demoHireData from "./demo-hire.json";
import { offerLetter, reminderEmail, taskBody, testEmail } from "./letters";
import { asCandidate, ensureDemoApp, noteDemoStage, studentsForRole } from "../student-portal/demo";
import { portfolioOf } from "./portfolio";
import { PASS_MARK, formatHireLocation, gradeFor, hoursFromNotes, inferOpening, parseHireRequest, templateById, testPackFor } from "./templates";
import type { Actor, Assignment, AutoKind, BoardEntry, CompanyProfile, EmailDraft, HireRun, HireState, Move, Phase, Recipient, RunEvent, RunMessage, Verification } from "./types";

const KEY = "risecrew-hire-v13";
type SavedHire = Omit<HireState, "v"> & { v: number };
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export const STAGE_TITLE: Record<BoardStage, string> = {
  sourced: "Sourced",
  worktest: "Test sent",
  "test-sent": "Test sent",
  submitted: "Submitted",
  verified: "AI reviewed",
  "ai-reviewed": "AI reviewed",
  interview: "Technical round",
  technical: "Technical round",
  hr: "HR round",
  offer: "Offer",
  joined: "Joined",
};

export const defaultCompany = (): CompanyProfile => ({
  name: COMPANY.name,
  logo: COMPANY.logo,
  address: COMPANY.address,
  hrName: COMPANY.hrName,
});

const uid = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
const first = (name: string) => name.split(" ")[0];
/** Candidates found live (Crustdata via the backend) that are not in the demo list. */
export function liveCandidates(s: HireState = getState()): Candidate[] {
  const seen = new Set(CANDIDATES.map((c) => c.id));
  const out: Candidate[] = [];
  s.runs.forEach((r) =>
    r.candidates.forEach((c) => {
      if (!seen.has(c.id)) {
        seen.add(c.id);
        out.push(c);
      }
    }),
  );
  return out;
}
export const candidateById = (id: string) => CANDIDATES.find((c) => c.id === id) ?? liveCandidates().find((c) => c.id === id);
export const openingOf = (candidateId: string) =>
  Object.entries(CANDIDATES_BY_JOB).find(([, ids]) => ids.includes(candidateId))?.[0] ??
  getState().runs.find((r) => r.candidates.some((c) => c.id === candidateId))?.openingId ??
  "ai-blr";
export const openingTitle = (openingId: string) => {
  const o = OPENINGS.find((x) => x.id === openingId);
  return o ? `${o.title}, ${o.location.split(/[,/]/)[0].trim()}` : "Opening";
};

/* ---------- seed data ---------- */

function seedBoard(now: number): Record<string, BoardEntry> {
  const board: Record<string, BoardEntry> = {};
  const order: BoardStage[] = ["sourced", "worktest", "verified", "interview", "offer"];
  CANDIDATES.forEach((c, i) => {
    const upto = order.indexOf(c.stage);
    const base = now - (3 * DAY + i * 37 * MIN);
    const moves: Move[] = [];
    order.slice(0, upto + 1).forEach((to, k) => {
      const at = base + k * 9 * HOUR;
      const from = k === 0 ? null : order[k - 1];
      if (to === "sourced")
        moves.push({ from, to, at, by: "scout", reason: c.source === "Crustdata" ? `Found via Crustdata · ${c.match}% match` : `Parsed from an uploaded resume · ${c.match}% match` });
      if (to === "worktest") moves.push({ from, to, at, by: "captain", reason: "Work test sent after your approval" });
      if (to === "verified")
        moves.push({ from, to, at, by: "proof", reason: `Work test ${c.workTest?.score ?? c.blindScore}% · claims checked` });
      if (to === "interview") moves.push({ from, to, at, by: "owner", reason: "Strong work test, wants to meet" });
      if (to === "offer") moves.push({ from, to, at, by: "owner", reason: "Offer approved by you" });
    });
    board[c.id] = { stage: c.stage, moves };
  });
  return board;
}

function seedRun(
  now: number,
  id: string,
  title: string,
  ago: number,
  status: string,
  result: string,
  request: string,
  steps: [Actor, string, string?][],
): HireRun {
  const created = now - ago;
  const events: RunEvent[] = steps.map(([by, text, tool], i) => ({ id: `${id}-e${i}`, by, text, tool, at: created + i * 6 * MIN }));
  return {
    id,
    openingId: id,
    role: title,
    title,
    request,
    location: OPENINGS.find((o) => o.id === id)?.location ?? "",
    pay: OPENINGS.find((o) => o.id === id)?.salary ?? "",
    createdAt: created,
    updatedAt: events[events.length - 1]?.at ?? created,
    phase: "done",
    seed: { status, result },
    plan: [],
    messages: [],
    events,
    skills: [],
    skillsReady: true,
    questions: [],
    candidates: [],
    found: 0,
    verify: {},
    test: { notes: "", picked: [], recipients: [] },
  };
}

function seedRuns(now: number): HireRun[] {
  return [
    seedRun(now, "design-mum", "Verify Isha Menon's Figma work", 70 * MIN, "Done", "4 of 5 claims verified. Interview-count claim is still unclear, ask in the interview.", "Check Isha Menon's portfolio and the claims on her resume.", [
      ["owner", "Asked Proof to verify Isha Menon's portfolio"],
      ["proof", "Opened portfolio.example.in/isha-menon/figma", "Olostep"],
      ["proof", "Matched 5 resume claims with the Figma file", "Olostep"],
      ["proof", "Marked 4 verified and 1 unclear"],
    ]),
    seedRun(now, "mkt-del", "Campaign work test, 3 candidates", DAY + 2 * HOUR, "Done", "Aditi Ghosh scored 85% and moved to Verified. 2 others are below the pass mark.", "Send the campaign work test to the top 3 marketers.", [
      ["owner", "Approved sending the campaign test to 3 candidates"],
      ["captain", "Sent the work test by email", "Resend"],
      ["proof", "Graded 3 submissions blind", "Gemini"],
      ["proof", "Moved Aditi Ghosh to Verified · work test 85%"],
    ]),
    seedRun(now, "acc-surat", "Accountant, Surat", 2 * DAY + 3 * HOUR, "Offer approved", "Offer approved for Imran Shaikh at ₹28k / month. Captain drafted the letter for you to send.", "I need an accountant for my trading shop in Surat. Must know Tally and GST returns.", [
      ["owner", "Started the hire for an accountant in Surat"],
      ["captain", "Made a 6 step plan", "LangGraph"],
      ["scout", "Found 24 people and ranked the top 8", "Crustdata"],
      ["proof", "Checked claims. 1 false claim flagged on Vikram Joshi", "Olostep"],
      ["proof", "Graded 4 GST work tests"],
      ["owner", "Moved Imran Shaikh to Offer"],
      ["captain", "Drafted the offer letter"],
    ]),
  ];
}

function seedAssignments(now: number): Record<string, Assignment> {
  return {
    "seed-kabir": {
      token: "seed-kabir",
      candidateId: "kabir-sen",
      name: "Kabir Sen",
      role: "ML Engineer",
      taskTitle: "Work test",
      taskBody: "",
      deadlineAt: now + 4 * HOUR,
      sentAt: now - DAY,
      reminderAt: now - 40 * MIN,
      status: "sent",
    },
    "seed-samir": {
      token: "seed-samir",
      candidateId: "samir-khan",
      name: "Samir Khan",
      role: "Frontend Developer",
      taskTitle: "Work test",
      taskBody: "",
      deadlineAt: now - 3 * HOUR,
      sentAt: now - 3 * DAY,
      status: "sent",
    },
  };
}

/** A hire already in progress (work test sent), captured from the real demo flow, so a first visit never lands on an empty workspace. */
interface DemoHire {
  base: number;
  activeId: string;
  run: HireRun;
  board: Record<string, BoardEntry>;
  assignments: Record<string, Assignment>;
  contacts: HireState["contacts"];
  notices: HireState["notices"];
  preview: HireState["preview"];
  nudge: HireState["nudge"];
}

function demoHire(now: number): DemoHire {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const delta = now - (demoHireData as unknown as DemoHire).base;
  const walk = (v: unknown): unknown => {
    if (typeof v === "number") return v > 1e12 ? v + delta : v;
    if (typeof v === "string") return v.replace(/__ORIGIN__/g, origin);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  return walk(demoHireData) as DemoHire;
}

function freshState(now: number): HireState {
  const d = demoHire(now);
  return {
    v: 12,
    runs: [d.run, ...seedRuns(now)],
    activeId: d.activeId,
    board: { ...seedBoard(now), ...d.board },
    company: defaultCompany(),
    contacts: d.contacts,
    assignments: { ...seedAssignments(now), ...d.assignments },
    rounds: {},
    notices: d.notices,
    nudge: d.nudge,
    preview: d.preview,
  };
}

function fillState(s: SavedHire): HireState {
  return {
    ...s,
    v: 12,
    company: s.company?.name ? s.company : defaultCompany(),
    contacts: s.contacts ?? {},
    assignments: s.assignments ?? seedAssignments(Date.now()),
    rounds: s.rounds ?? {},
    notices: s.notices ?? [],
    nudge: s.nudge ?? null,
    preview: s.preview ?? null,
  };
}

/* ---------- store ---------- */

let state: HireState | null = null;
const SERVER_STATE: HireState = freshState(Date.UTC(2026, 11, 1));
const listeners = new Set<() => void>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();

function load(): HireState {
  if (typeof window === "undefined") return SERVER_STATE;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedHire;
      if ((parsed?.v === 11 || parsed?.v === 12) && Array.isArray(parsed.runs) && parsed.board) return repair(fillState(parsed));
    }
  } catch {
    /* corrupt storage: start fresh */
  }
  return freshState(Date.now());
}

/** A page closed while an async (non-scheduled) step was in flight leaves a half state. Put it back. */
function repair(s: HireState): HireState {
  return {
    ...s,
    runs: s.runs.map((r) => {
      if (r.phase === "test-formatting" && !r.test.task) return { ...r, phase: "test-notes" as Phase };
      // A reload while waiting on the live backend: carry on with the candidates we have.
      if (r.phase === "searching" && !r.auto && r.liveWait && r.backendId) return r; // resumed by resumeLive
      if (r.phase === "searching" && !r.auto) return { ...r, liveWait: false, auto: { kind: "search" as AutoKind, idx: 0, nextAt: Date.now() } };
      return r;
    }),
  };
}

function persist() {
  if (typeof window === "undefined" || !state) return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: keep working in memory */
  }
}

export function getState(): HireState {
  if (!state) {
    state = load();
    if (typeof window !== "undefined") {
      const s = state;
      queueMicrotask(() => {
        s.runs.forEach((r) => {
          if (r.auto) schedule(r.id);
          else if (r.phase === "searching" && r.liveWait && r.backendId) resumeLive(r.id, r.backendId);
        });
        tickReminders();
      });
      window.addEventListener("storage", (e) => {
        if (e.key !== KEY || !e.newValue) return;
        try {
          const parsed = JSON.parse(e.newValue) as SavedHire;
          if (parsed?.v === 11 || parsed?.v === 12) {
            state = repair(fillState(parsed));
            listeners.forEach((l) => l());
          }
        } catch {
          /* ignore a bad write from another tab */
        }
      });
      window.setInterval(() => tickReminders(), 60_000);
    }
  }
  return state;
}
export const getServerState = () => SERVER_STATE;

export function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function commit(next: HireState) {
  state = next;
  persist();
  listeners.forEach((l) => l());
}

export function applyState(fn: (s: HireState) => HireState) {
  const next = fn(getState());
  commit(next);
  return next;
}

export function updateRun(id: string, fn: (r: HireRun) => HireRun, s: HireState = getState()): HireState {
  return { ...s, runs: s.runs.map((r) => (r.id === id ? { ...fn(r), updatedAt: Date.now() } : r)) };
}

export const findRun = (s: HireState, id?: string | null) => (id ? s.runs.find((r) => r.id === id) : undefined);
export const activeRun = (s: HireState) => findRun(s, s.activeId);

const ev = (by: Actor, text: string, at: number, tool?: string): RunEvent => ({ id: uid("e"), by, text, at, tool });
const msg = (from: Actor, text: string, at: number, extra: Partial<RunMessage> = {}): RunMessage => ({ id: uid("m"), from, text, at, ...extra });

export function logMove(s: HireState, candidateId: string, to: BoardStage, by: Actor, reason: string, at: number, runId?: string, badges?: string[]): HireState {
  const cur = s.board[candidateId] ?? { stage: candidateById(candidateId)?.stage ?? "sourced", moves: [] };
  const entry: BoardEntry = {
    stage: to,
    moves: cur.stage === to && cur.moves.length ? [...cur.moves, { from: cur.stage, to, by, reason, at, runId }] : [...cur.moves, { from: cur.moves.length ? cur.stage : null, to, by, reason, at, runId }],
    badges: badges ?? cur.badges,
  };
  noteDemoStage(candidateId, to, at);
  return { ...s, board: { ...s.board, [candidateId]: entry } };
}

function setBadges(s: HireState, candidateId: string, badges: string[]): HireState {
  const cur = s.board[candidateId];
  if (!cur) return s;
  return { ...s, board: { ...s.board, [candidateId]: { ...cur, badges } } };
}

/* ---------- agent scripts ---------- */

type Step = { delay: number; apply: (s: HireState, run: HireRun, at: number) => HireState };

function planSteps(): ChatStep[] {
  return [
    { agent: "scout", label: "Turn your request into a skills checklist" },
    { agent: "scout", label: "Find candidates via Crustdata and resumes" },
    { agent: "proof", label: "Verify claims and public work with Olostep" },
    { agent: "scout", label: "Write the work test from your notes" },
    { agent: "proof", label: "Grade every answer blind" },
    { agent: "captain", label: "Ask you before tests and offers go out" },
  ];
}

function verificationOf(c: Candidate): Verification {
  const total = c.claims.length;
  const verified = c.claims.filter((x) => x.status === "verified").length;
  const bad = c.claims.find((x) => x.status === "false");
  const unclear = c.claims.find((x) => x.status === "unclear");
  if (bad) return { verified, total, flag: `False: ${bad.claim}`, badge: "1 claim false" };
  if (unclear) return { verified, total, flag: `Unclear: ${unclear.claim}`, badge: verified ? "Claim verified" : "Claim unclear" };
  return { verified, total, badge: verified ? "Claim verified" : "Not checked" };
}

function script(kind: AutoKind, run: HireRun): Step[] {
  if (kind === "plan")
    return [
      {
        delay: 700,
        apply: (s, r, at) => updateRun(r.id, (x) => ({ ...x, events: [...x.events, ev("captain", `Read the request: ${r.role} · ${r.location} · ${r.pay}`, at, "LangGraph")] }), s),
      },
      {
        delay: 1500,
        apply: (s, r, at) =>
          updateRun(
            r.id,
            (x) => ({
              ...x,
              phase: "plan-review",
              plan: x.livePlan?.steps ?? planSteps(),
              messages: [
                ...x.messages,
                msg(
                  "captain",
                  x.livePlan?.summary
                    ? `${x.livePlan.summary} Approve it and the crew starts. Nothing reaches candidates without your OK.`
                    : `Here is my plan for the ${r.role} hire. Approve it and the crew starts. Nothing reaches candidates without your OK.`,
                  at,
                  { steps: x.livePlan?.steps ?? planSteps() },
                ),
              ],
              events: [...x.events, ev("captain", `Made a ${(x.livePlan?.steps ?? planSteps()).length} step plan`, at, "LangGraph"), ev("captain", "Waiting for your approval of the plan", at)],
            }),
            s,
          ),
      },
    ];

  if (kind === "search") {
    const cands = run.candidates;
    const steps: Step[] = [
      {
        delay: 1000,
        apply: (s, r, at) =>
          updateRun(
            r.id,
            (x) => ({
              ...x,
              skillsReady: true,
              messages: [
                ...x.messages,
                msg("scout", `Skills checklist is ready: ${x.skills.filter((k) => k.level === "Must have").length} must have, ${x.skills.filter((k) => k.level !== "Must have").length} good to have. Searching now.`, at, {
                  chips: x.skills.filter((k) => k.level === "Must have").map((k) => k.skill.split(/[(:]/)[0].trim()).slice(0, 4),
                }),
              ],
              events: [...x.events, ev("scout", `Built the skills checklist (${x.skills.length} items)`, at, "Gemini")],
            }),
            s,
          ),
      },
      {
        delay: 1200,
        apply: (s, r, at) => updateRun(r.id, (x) => ({ ...x, events: [...x.events, ev("scout", `Searched profiles for ${r.role} in ${r.location}`, at, "Crustdata")] }), s),
      },
    ];
    cands.forEach((c, i) =>
      steps.push({
        delay: 450,
        apply: (s, r, at) => {
          const next = updateRun(r.id, (x) => ({ ...x, found: i + 1 }), s);
          const via = c.source === "RiseCrew" ? "RiseCrew registered" : c.source === "Crustdata" ? "Found via Crustdata" : "From an uploaded resume";
          return logMove(next, c.id, "sourced", "scout", `${via} · ${c.match}% match`, at, r.id, c.badges);
        },
      }),
    );
    steps.push({
      delay: 500,
      apply: (s, r, at) =>
        updateRun(
          r.id,
          (x) => ({
            ...x,
            phase: "verifying",
            messages: [
              ...x.messages,
              msg("scout", `Found ${cands.length} people who match the must-have skills. ${first(cands[0]?.name ?? "")} is the top match at ${cands[0]?.match ?? 0}%. Proof is checking their claims next.`, at),
            ],
            events: [...x.events, ev("scout", `Ranked ${cands.length} candidates and wrote ${x.questions.length} screening questions`, at, "Gemini")],
          }),
          s,
        ),
    });
    cands.forEach((c) =>
      steps.push({
        delay: 900,
        apply: (s, r, at) => {
          const v = verificationOf(c);
          const next = updateRun(
            r.id,
            (x) => ({ ...x, verify: { ...x.verify, [c.id]: v }, events: [...x.events, ev("proof", `Checked ${c.name}: ${v.verified} of ${v.total} claims verified`, at, "Olostep")] }),
            s,
          );
          return setBadges(next, c.id, [v.badge]);
        },
      }),
    );
    steps.push({
      delay: 700,
      apply: (s, r, at) => {
        const flagged = cands.filter((c) => verificationOf(c).flag);
        return updateRun(
          r.id,
          (x) => ({
            ...x,
            phase: "shortlist",
            messages: [
              ...x.messages,
              msg(
                "proof",
                `Checked all ${cands.length} with Olostep. ${cands.reduce((n, c) => n + verificationOf(c).verified, 0)} claims verified.${flagged.length ? ` ${flagged.length} need a question in the interview.` : ""}`,
                at,
              ),
              msg("captain", "Shortlist is ready. Next, write the work test and pick who gets it.", at + 1),
            ],
            events: [...x.events, ev("captain", "Shortlist ready for the work test", at)],
          }),
          s,
        );
      },
    });
    return steps;
  }

  if (kind === "test") {
    const recips = run.test.recipients;
    const steps: Step[] = [];
    recips.forEach((rc, i) =>
      steps.push({
        delay: i === 0 ? 1200 : 800,
        apply: (s, r, at) => {
          const c = candidateById(rc.id);
          const pack = testPackFor(r.openingId);
          const mins = 95 + ((i * 17) % 25);
          return updateRun(
            r.id,
            (x) => ({
              ...x,
              test: {
                ...x.test,
                recipients: x.test.recipients.map((y) =>
                  y.id === rc.id ? { ...y, status: "submitted", submittedAt: at, timeTaken: `1 h ${mins - 60} min`, files: pack.files, note: pack.notesByRank[i % pack.notesByRank.length] } : y,
                ),
              },
              events: [...x.events, ev("captain", `${c?.name ?? "A candidate"} submitted the work test`, at)],
            }),
            s,
          );
        },
      }),
    );
    recips.forEach((rc, i) => {
      steps.push({
        delay: 500,
        apply: (s, r) => updateRun(r.id, (x) => ({ ...x, test: { ...x.test, recipients: x.test.recipients.map((y) => (y.id === rc.id ? { ...y, status: "grading" } : y)) } }), s),
      });
      steps.push({
        delay: 1100,
        apply: (s, r, at) => {
          const c = candidateById(rc.id);
          if (!c || !r.test.task) return s;
          const g = gradeFor(c, r.test.task, i);
          const next = updateRun(
            r.id,
            (x) => ({
              ...x,
              test: { ...x.test, recipients: x.test.recipients.map((y) => (y.id === rc.id ? { ...y, status: "graded", grade: g, gradedAt: at } : y)) },
              events: [...x.events, ev("proof", `Graded ${c.name} blind: ${g.score}%`, at, "Gemini")],
            }),
            s,
          );
          const v = r.verify[c.id];
          return setBadges(next, c.id, [...(v ? [v.badge] : []), g.score >= PASS_MARK ? `Test passed ${g.score}%` : `Needs review ${g.score}%`]);
        },
      });
    });
    steps.push({
      delay: 500,
      apply: (s, r, at) => {
        const run2 = findRun(s, r.id)!;
        const passed = run2.test.recipients.filter((y) => (y.grade?.score ?? 0) >= PASS_MARK).length;
        const rest = run2.test.recipients.length - passed;
        return updateRun(
          r.id,
          (x) => ({
            ...x,
            phase: "graded",
            messages: [...x.messages, msg("proof", `All ${x.test.recipients.length} answers graded blind. ${passed} passed (${PASS_MARK}% or more)${rest ? `, ${rest} need${rest === 1 ? "s" : ""} your review` : ""}.`, at)],
            events: [...x.events, ev("proof", `Grading done: ${passed} passed`, at)],
          }),
          s,
        );
      },
    });
    return steps;
  }

  // offer
  return [
    {
      delay: 1600,
      apply: (s, r, at) => {
        const c = candidateById(r.offer?.candidateId ?? "");
        if (!c || !r.offer) return s;
        const company = s.company ?? defaultCompany();
        const letter = offerLetter({ company, name: c.name, role: r.role, salary: r.offer.salary, start: r.offer.start });
        return updateRun(
          r.id,
          (x) => ({
            ...x,
            phase: "done",
            offer: { ...x.offer!, letter },
            messages: [...x.messages, msg("captain", `Offer letter for ${c.name} is drafted. It is not sent. Review it and send it yourself when ready.`, at)],
            events: [...x.events, ev("captain", `Drafted the offer letter for ${c.name}`, at, "Gemini")],
          }),
          s,
        );
      },
    },
  ];
}

function startAuto(s: HireState, id: string, kind: AutoKind): HireState {
  const run = findRun(s, id);
  if (!run) return s;
  const steps = script(kind, run);
  return updateRun(id, (r) => ({ ...r, auto: { kind, idx: 0, nextAt: Date.now() + steps[0].delay } }), s);
}

function schedule(id: string) {
  const prev = timers.get(id);
  if (prev) clearTimeout(prev);
  const run = findRun(getState(), id);
  if (!run?.auto) return;
  const wait = Math.max(0, run.auto.nextAt - Date.now());
  timers.set(
    id,
    setTimeout(() => {
      timers.delete(id);
      tick(id);
    }, wait),
  );
}

function tick(id: string) {
  let s = getState();
  let run = findRun(s, id);
  let changed = false;
  while (run?.auto && Date.now() >= run.auto.nextAt) {
    const { kind, idx, nextAt } = run.auto;
    const steps = script(kind, run);
    const step = steps[idx];
    if (!step) {
      s = updateRun(id, (r) => ({ ...r, auto: undefined }), s);
      changed = true;
      break;
    }
    s = step.apply(s, run, Math.min(Date.now(), nextAt));
    const following = steps[idx + 1];
    s = updateRun(id, (r) => ({ ...r, auto: following ? { kind, idx: idx + 1, nextAt: nextAt + following.delay } : undefined }), s);
    changed = true;
    run = findRun(s, id);
  }
  if (changed) commit(s);
  schedule(id);
}

function run(s: HireState, id: string) {
  commit(s);
  schedule(id);
}

/* ---------- owner actions ---------- */

export interface NewRunInput {
  request: string;
  templateId?: string | null;
  location: string;
  pay: string;
}

export async function createRun(input: NewRunInput): Promise<string> {
  const prompt = `${input.request}\nLocation: ${input.location}\nPay: ${input.pay}`;
  const tpl = templateById(input.templateId);
  const parsed = tpl ? {} : parseHireRequest(input.request);
  const openingId = tpl?.id ?? inferOpening(input.request);
  let backendId: string | undefined;
  let livePlan: HireRun["livePlan"];
  let liveTitle: string | undefined;
  let liveLocation: string | undefined;
  await apiReachable();
  if (isLiveApi()) {
    try {
      // Captain plans on the backend (Gemini, Groq fallback) and pauses for approval.
      backendId = (await startRun(prompt))?.runId;
      if (backendId) {
        const ws = await getWorkspace(backendId);
        livePlan = planFrom(ws);
        liveTitle = ws.title?.trim() || undefined;
        liveLocation = ws.location?.trim() ? formatHireLocation(ws.location) : undefined;
      }
    } catch {
      /* backend unreachable: run on the local demo data */
    }
  }
  // Role skills, questions and a starting shortlist. Live candidates replace these after plan approval.
  const data: WorkspaceData = workspaceFor(openingId);
  const role = tpl?.role ?? liveTitle ?? parsed.role ?? "New role";
  const location = tpl ? input.location : (liveLocation ?? parsed.location ?? input.location);
  const now = Date.now();
  const id = uid("run");
  const extras = isLiveApi()
    ? []
    : studentsForRole(role).slice(0, 2).map((stu) => {
        ensureDemoApp(stu, openingId, role);
        return asCandidate(stu, openingId);
      });
  const candidates = [...data.candidates.slice(0, 4), ...extras];
  const newRun: HireRun = {
    id,
    openingId,
    role,
    title: `${role} · ${location}`,
    request: input.request,
    location,
    pay: input.pay,
    createdAt: now,
    updatedAt: now,
    backendId,
    livePlan,
    phase: "planning",
    plan: [],
    messages: [],
    events: [ev("owner", `Started the hire: ${role} · ${input.location} · ${input.pay}`, now)],
    skills: data.skills,
    skillsReady: false,
    questions: data.questions,
    candidates,
    found: 0,
    verify: {},
    test: { notes: testPackFor(openingId).notes, picked: [], recipients: [] },
  };
  const s = getState();
  run(startAuto({ ...s, runs: [newRun, ...s.runs], activeId: id }, id, "plan"), id);
  return id;
}

export function setActive(id: string) {
  const s = getState();
  if (s.activeId === id || !findRun(s, id) || findRun(s, id)?.seed) return;
  commit({ ...s, activeId: id });
}

export function approvePlan(id: string) {
  const r = findRun(getState(), id);
  if (!r || r.phase !== "plan-review") return;
  const now = Date.now();
  const s = updateRun(id, (x) => ({ ...x, phase: "searching", events: [...x.events, ev("owner", "Approved the plan", now)], messages: [...x.messages, msg("owner", "Plan approved. Go ahead.", now)] }));
  if (!r.backendId) {
    run(startAuto(s, id, "search"), id);
    return;
  }
  commit(
    updateRun(
      id,
      (x) => ({
        ...x,
        liveWait: true,
        messages: [...x.messages, msg("captain", "Thanks. Scout is searching Crustdata live and Proof will check the top people with Olostep. This takes about a minute.", Date.now())],
      }),
      s,
    ),
  );
  void pullLive(id, r.backendId).finally(() => finishLiveWait(id));
}

const AGENTS = new Set(["captain", "scout", "proof", "rise"]);

/** Captain's latest plan message from the backend, if it looks usable. */
function planFrom(d: WorkspaceData): HireRun["livePlan"] {
  const m = [...d.chat].reverse().find((c) => c.from === "captain" && c.steps?.length);
  const steps = (m?.steps ?? []).filter((st) => AGENTS.has(st.agent) && st.label?.trim()).slice(0, 8);
  if (!m || steps.length < 3) return undefined;
  return { summary: m.text.trim(), steps };
}

function applyLive(id: string, d: WorkspaceData) {
  const cands = d.candidates.slice(0, 6);
  if (!cands.length) return;
  commit(
    updateRun(id, (x) => ({
      ...x,
      candidates: cands,
      skills: d.skills.length ? d.skills : x.skills,
      questions: d.questions.length ? d.questions : x.questions,
    })),
  );
}

/* A reload aborts the in-flight approval request. Ignore that abort so the next page can poll the backend. */
let leaving = false;
if (typeof window !== "undefined") window.addEventListener("beforeunload", () => (leaving = true));

function finishLiveWait(id: string) {
  if (leaving) return;
  commit(updateRun(id, (x) => ({ ...x, liveWait: false })));
  const cur = findRun(getState(), id);
  if (cur?.phase === "searching" && !cur.auto) run(startAuto(getState(), id, "search"), id);
}

/** After a reload mid-search the backend keeps working: poll it instead of dropping the live shortlist. */
function resumeLive(id: string, backendId: string) {
  const started = Date.now();
  const poll = async () => {
    try {
      const d = await getWorkspace(backendId);
      if (d.pendingApproval?.type !== "plan" && d.candidates.length) {
        applyLive(id, d);
        return finishLiveWait(id);
      }
    } catch {
      /* try again */
    }
    if (Date.now() - started > 150_000) return finishLiveWait(id);
    setTimeout(poll, 4000);
  };
  void poll();
}

/** Resume the backend graph (Crustdata search, Olostep checks) and use its shortlist. */
async function pullLive(id: string, backendId: string) {
  try {
    // Do not keep a live demo waiting forever: after 2.5 minutes carry on with the sample shortlist.
    const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error("timeout")), 150_000));
    await Promise.race([decideApproval(backendId, "approve"), timeout]);
    applyLive(id, await getWorkspace(backendId));
  } catch {
    if (leaving) return;
    const at = Date.now();
    commit(updateRun(id, (x) => ({ ...x, messages: [...x.messages, msg("scout", "The live search did not answer in time, so I am using the sample shortlist for this role.", at)] })));
  }
}

export function rejectPlan(id: string, reason?: string) {
  const r = findRun(getState(), id);
  if (!r || r.phase !== "plan-review") return;
  if (r.backendId) decideApproval(r.backendId, "reject", reason).catch(() => {});
  const now = Date.now();
  commit(
    updateRun(id, (x) => ({
      ...x,
      phase: "plan-rejected",
      events: [...x.events, ev("owner", `Sent the plan back${reason ? `: ${reason}` : ""}`, now)],
      messages: [
        ...x.messages,
        ...(reason ? [msg("owner", reason, now)] : []),
        msg("captain", "Stopped. Nothing was searched or sent. Tell me what to change, then ask me to plan again.", now + 1),
      ],
    })),
  );
}

export function replan(id: string) {
  const r = findRun(getState(), id);
  if (!r || r.phase !== "plan-rejected") return;
  const now = Date.now();
  const s = updateRun(id, (x) => ({ ...x, phase: "planning", events: [...x.events, ev("owner", "Asked Captain to plan again", now)] }));
  if (!r.backendId) {
    run(startAuto(s, id, "plan"), id);
    return;
  }
  // The rejected backend run is closed, so Captain starts a fresh one.
  commit(s);
  void (async () => {
    let backendId: string | undefined;
    let livePlan: HireRun["livePlan"];
    try {
      backendId = (await startRun(`${r.request}\nLocation: ${r.location}\nPay: ${r.pay}`))?.runId;
      if (backendId) livePlan = planFrom(await getWorkspace(backendId));
    } catch {
      /* plan locally */
    }
    run(startAuto(updateRun(id, (x) => ({ ...x, backendId, livePlan })), id, "plan"), id);
  })();
}

export function sendNote(id: string, text: string) {
  const now = Date.now();
  commit(updateRun(id, (x) => ({ ...x, messages: [...x.messages, msg("owner", text, now)], events: [...x.events, ev("owner", `Note to Captain: ${text}`, now)] })));
  setTimeout(() => {
    const r = findRun(getState(), id);
    if (!r) return;
    const reply =
      r.phase === "plan-rejected"
        ? "Got it. I will use this when I plan again."
        : "Noted. I added this to the brief. I will still ask you before anything goes to candidates.";
    commit(updateRun(id, (x) => ({ ...x, messages: [...x.messages, msg("captain", reply, Date.now())] })));
  }, 900);
}

export function beginTest(id: string) {
  const r = findRun(getState(), id);
  if (!r || r.phase !== "shortlist") return;
  const now = Date.now();
  commit(updateRun(id, (x) => ({ ...x, phase: "test-notes", events: [...x.events, ev("owner", "Moved on to the work test", now)] })));
}

export function setNotes(id: string, notes: string) {
  commit(updateRun(id, (x) => ({ ...x, test: { ...x.test, notes } })));
}

export async function formatTest(id: string) {
  const r = findRun(getState(), id);
  if (!r || (r.phase !== "test-notes" && r.phase !== "test-ready")) return;
  const started = Date.now();
  commit(updateRun(id, (x) => ({ ...x, phase: "test-formatting", events: [...x.events, ev("owner", "Asked Scout to format the work test", started)] })));
  const pack = testPackFor(r.openingId);
  let task = pack.task;
  try {
    task = await formatWorkTest(r.test.notes, r.openingId);
  } catch {
    /* use the role's default task */
  }
  const left = 1500 - (Date.now() - started);
  if (left > 0) await new Promise((res) => setTimeout(res, left));
  const hours = hoursFromNotes(r.test.notes);
  const finalTask = hours ? { ...task, time: hours } : task;
  const at = Date.now();
  const picked = r.candidates.filter((c) => !verificationOf(c).flag?.startsWith("False")).map((c) => c.id);
  commit(
    updateRun(id, (x) => ({
      ...x,
      phase: "test-ready",
      test: { ...x.test, task: finalTask, picked: x.test.picked.length ? x.test.picked : picked },
      messages: [...x.messages, msg("scout", `Work test is ready: "${finalTask.title}", ${finalTask.time}. Pick who gets it and send it.`, at)],
      events: [...x.events, ev("scout", `Formatted the work test (${finalTask.steps.length} steps, ${finalTask.time})`, at, "Gemini")],
    })),
  );
}

export function editTest(id: string) {
  const r = findRun(getState(), id);
  if (!r || r.phase !== "test-ready") return;
  commit(updateRun(id, (x) => ({ ...x, phase: "test-notes" })));
}

export function togglePick(id: string, candidateId: string) {
  commit(
    updateRun(id, (x) => ({
      ...x,
      test: { ...x.test, picked: x.test.picked.includes(candidateId) ? x.test.picked.filter((p) => p !== candidateId) : [...x.test.picked, candidateId] },
    })),
  );
}

function tickReminders() {
  const s = getState();
  const now = Date.now();
  let next = s;
  const emails: EmailDraft[] = [];
  for (const a of Object.values(s.assignments)) {
    if (a.status !== "sent" || a.reminderAt) continue;
    if (now >= a.deadlineAt || now < a.deadlineAt - 5 * HOUR) continue;
    const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
    const mail = reminderEmail({ company: s.company, name: a.name, role: a.role, deadlineAt: a.deadlineAt, link: `${origin}/submit/${a.token}` });
    next = {
      ...next,
      assignments: { ...next.assignments, [a.token]: { ...a, reminderAt: now } },
      notices: [{ id: uid("n"), title: `Reminder sent to ${a.name}`, body: mail.subject, href: "/app/board", at: now }, ...next.notices].slice(0, 30),
    };
    emails.push({
      ...mail,
      kind: "reminder",
      sent: false,
      to: a.email || "(no email yet — add a contact on the profile)",
      token: a.token,
      candidateId: a.candidateId,
    });
  }
  if (!emails.length) return;
  commit({
    ...next,
    preview: emails,
    nudge: { id: uid("g"), text: `Reminder logged. The board shows the time it went out.`, href: "/app/board" },
  });
}


function rememberContact(s: HireState, c: Candidate): HireState {
  const contact = portfolioOf(c, s.contacts[c.id]);
  const cur = s.contacts[c.id] ?? {};
  const next = {
    email: cur.email || contact.email,
    whatsapp: cur.whatsapp || contact.whatsapp,
    github: cur.github || contact.github,
    linkedin: cur.linkedin || contact.linkedin,
    cv: cur.cv || contact.cv,
  };
  if (!next.email && !next.whatsapp && !next.github && !next.linkedin && !next.cv) return s;
  return { ...s, contacts: { ...s.contacts, [c.id]: { ...cur, ...next } } };
}

export async function sendTest(id: string) {
  const r = findRun(getState(), id);
  if (!r || r.phase !== "test-ready" || !r.test.picked.length || !r.test.task) return;
  if (r.backendId) decideApproval(r.backendId, "approve", "work test").catch(() => {});
  const now = Date.now();
  const deadline = now + 48 * HOUR;
  const order = r.candidates.filter((c) => r.test.picked.includes(c.id));
  const company = getState().company;
  const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const taskText = taskBody(r.test.task);
  let built = order.map((c) => {
    const token = uid("t").replace(/[^a-z0-9]/gi, "").slice(0, 16);
    const contact = portfolioOf(c, getState().contacts[c.id]);
    const link = `${origin}/submit/${token}`;
    const mail = testEmail({ company, name: c.name, role: r.role, taskTitle: r.test.task!.title, taskBody: taskText, deadlineAt: deadline, link });
    return { c, token, contact, mail, sent: false };
  });
  if (isLiveApi()) {
    try {
      const res = await sendWorkTests({
        role: r.role,
        task: r.test.task,
        jobId: r.backendId,
        hours: 48,
        candidates: built.map((b) => ({ id: b.c.id, name: b.c.name, email: b.contact.email })),
      });
      built = built.map((b) => {
        const found = res.previews.find((x) => x.candidateId === b.c.id);
        if (!found?.token) return b;
        return { ...b, token: found.token, sent: found.sent, mail: { subject: found.subject, body: found.body } };
      });
    } catch {
      /* keep the in-app preview so the flow still works */
    }
  }
  const recipients: Recipient[] = built.map((b) => ({ id: b.c.id, status: "sent", sentAt: now }));
  const assignments = { ...getState().assignments };
  const previews: EmailDraft[] = built.map((b) => {
    assignments[b.token] = {
      token: b.token,
      candidateId: b.c.id,
      runId: id,
      name: b.c.name,
      email: b.contact.email,
      role: r.role,
      taskTitle: r.test.task!.title,
      taskBody: taskText,
      deadlineAt: deadline,
      sentAt: now,
      status: "sent",
    };
    return {
      to: b.contact.email || "(no email yet — add a contact on the profile)",
      subject: b.mail.subject,
      body: b.mail.body,
      kind: "test",
      sent: b.sent,
      token: b.token,
      candidateId: b.c.id,
    };
  });
  let s = updateRun(id, (x) => ({
    ...x,
    phase: "test-out",
    test: { ...x.test, recipients, sentAt: now },
    events: [
      ...x.events,
      ev("owner", `Approved sending the work test to ${order.length}`, now),
      ev("captain", `Prepared the work test email for ${order.map((c) => first(c.name)).join(", ")}`, now, "Resend"),
    ],
    messages: [
      ...x.messages,
      msg("captain", `The test is ready for ${order.length} ${order.length === 1 ? "person" : "people"}, due in 2 days. The email preview has the submit link. Proof reviews the work after they submit.`, now),
    ],
  }));
  const names = order.map((c) => first(c.name)).join(", ");
  built.forEach((b) => {
    s = rememberContact(s, b.c);
  });
  const routeNotices = built.map((b) => {
    const dest = b.contact.email || b.contact.whatsapp;
    return {
      id: uid("n"),
      title: dest ? `Work test notification for ${b.c.name}` : `Ask ${b.c.name} for an email`,
      body: b.contact.email
        ? `Routed to ${b.contact.email} as an in-app notification. Nothing is emailed unless sending is already enabled.`
        : b.contact.whatsapp
          ? `No email on file. A WhatsApp draft is available on their profile.`
          : `No contact on file. Open their profile to ask for an email so you can send the work test.`,
      href: `/app/candidates/${b.c.id}`,
      at: now,
    };
  });
  s = {
    ...s,
    assignments,
    preview: previews,
    notices: [...routeNotices, ...s.notices].slice(0, 30),
    nudge: { id: uid("g"), text: `Test prepared for ${names}. Share the submit link. Due in 2 days.`, href: `/app/board?run=${id}` },
  };
  built.forEach((b) => {
    s = logMove(s, b.c.id, "test-sent", "captain", "Work test email prepared", now, id);
  });
  commit(s);
}

export function finishTests(id: string) {
  const r = findRun(getState(), id);
  if (!r || r.phase !== "graded") return;
  const now = Date.now();
  let s = getState();
  r.test.recipients.forEach((rc) => {
    const score = rc.grade?.score ?? 0;
    if (score >= PASS_MARK) {
      s = logMove(s, rc.id, "ai-reviewed", "proof", `Work test ${score}% · passed blind grading`, now, id);
      moveCandidate(rc.id, "ai-reviewed").catch(() => {});
    }
  });
  const passed = r.test.recipients.filter((rc) => (rc.grade?.score ?? 0) >= PASS_MARK).length;
  s = updateRun(id, (x) => ({ ...x, phase: "board", events: [...x.events, ev("proof", `Moved ${passed} candidates to Verified on the board`, now)] }), s);
  commit(s);
}

export function moveCard(candidateId: string, to: BoardStage, reason: string, by: Actor = "owner") {
  const s0 = getState();
  const cur = s0.board[candidateId];
  if (cur?.stage === to) return;
  const now = Date.now();
  let s = logMove(s0, candidateId, to, by, reason, now, s0.activeId ?? undefined);
  moveCandidate(candidateId, to).catch(() => {});
  const r = activeRun(s);
  const c = candidateById(candidateId);
  if (r && r.candidates.some((x) => x.id === candidateId)) {
    s = updateRun(
      r.id,
      (x) => ({
        ...x,
        phase: to === "interview" && x.phase === "board" ? "interview" : x.phase,
        interviewId: to === "interview" ? candidateId : x.interviewId,
        events: [...x.events, ev(by, `Moved ${c?.name ?? "a candidate"} to ${STAGE_TITLE[to]}: ${reason}`, now)],
      }),
      s,
    );
  }
  commit(s);
}

export function openOffer(id: string, candidateId?: string) {
  const r = findRun(getState(), id);
  if (!r) return;
  if (r.phase !== "interview" && r.phase !== "board" && r.phase !== "offer-review") return;
  const pick = candidateId ?? r.interviewId ?? r.candidates[0]?.id;
  if (!pick) return;
  const start = new Date(Date.now() + 30 * DAY).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  commit(updateRun(id, (x) => ({ ...x, phase: "offer-review", offer: { candidateId: pick, salary: x.offer?.salary ?? x.pay, start: x.offer?.start ?? start } })));
}

export function updateOffer(id: string, patch: { salary?: string; start?: string }) {
  commit(updateRun(id, (x) => (x.offer ? { ...x, offer: { ...x.offer, ...patch } } : x)));
}

export function approveOffer(id: string) {
  const r = findRun(getState(), id);
  if (!r || r.phase !== "offer-review" || !r.offer) return;
  const now = Date.now();
  const c = candidateById(r.offer.candidateId);
  let s = updateRun(id, (x) => ({
    ...x,
    phase: "offer-drafting",
    offer: { ...x.offer!, approvedAt: now },
    events: [...x.events, ev("owner", `Approved the offer for ${c?.name} at ${x.offer!.salary}`, now)],
  }));
  s = logMove(s, r.offer.candidateId, "offer", "owner", `Offer approved by you · ${r.offer.salary}`, now, id);
  moveCandidate(r.offer.candidateId, "offer").catch(() => {});
  run(startAuto(s, id, "offer"), id);
}

export function discardRun(id: string) {
  const s = getState();
  const t = timers.get(id);
  if (t) clearTimeout(t);
  timers.delete(id);
  commit({ ...s, runs: s.runs.filter((r) => r.id !== id), activeId: s.activeId === id ? null : s.activeId });
}

export function resetDemo() {
  timers.forEach((t) => clearTimeout(t));
  timers.clear();
  commit(freshState(Date.now()));
}

/* ---------- read helpers ---------- */

export const FLOW = [
  { key: "request", label: "New request" },
  { key: "plan", label: "Plan and approve" },
  { key: "candidates", label: "Candidates" },
  { key: "test", label: "Work test" },
  { key: "board", label: "Hiring Board" },
  { key: "offer", label: "Offer" },
] as const;

export function stepIndex(r: HireRun | undefined): number {
  if (!r) return 0;
  switch (r.phase) {
    case "planning":
    case "plan-review":
    case "plan-rejected":
      return 1;
    case "searching":
    case "verifying":
    case "shortlist":
      return 2;
    case "test-notes":
    case "test-formatting":
    case "test-ready":
    case "test-out":
    case "graded":
      return 3;
    case "board":
    case "interview":
      return 4;
    default:
      return 5;
  }
}

export const stepHref = (r: HireRun, i: number) =>
  ["/app", `/app/workspace/${r.id}`, `/app/workspace/${r.id}`, `/app/work-test?run=${r.id}`, `/app/board?run=${r.id}`, `/app/offer?run=${r.id}`][i];

export interface NextAction {
  label: string;
  /** page the action lives on */
  href: string;
  key: "approve-plan" | "replan" | "go-test" | "format" | "send-test" | "to-board" | "open-board" | "interview" | "go-offer" | "approve-offer" | "new" | "wait";
  busy?: boolean;
  owner: boolean;
}

/** Who to invite: the best passing grade, else the best grade (the owner can still meet them), else the top match. */
export function interviewPick(r: HireRun): string | undefined {
  const score = (x: { review?: { score: number }; grade?: { score: number } }) => x.review?.score ?? x.grade?.score ?? 0;
  const byScore = [...r.test.recipients].sort((a, b) => score(b) - score(a));
  return (byScore.find((x) => score(x) >= PASS_MARK) ?? byScore[0])?.id ?? r.candidates[0]?.id;
}

export function nextAction(r: HireRun): NextAction {
  const ws = `/app/workspace/${r.id}`;
  const wt = `/app/work-test?run=${r.id}`;
  const bd = `/app/board?run=${r.id}`;
  const of = `/app/offer?run=${r.id}`;
  const top = { id: interviewPick(r) };
  switch (r.phase) {
    case "planning":
      return { label: "Captain is planning", href: ws, key: "wait", busy: true, owner: false };
    case "plan-review":
      return { label: "Approve plan", href: ws, key: "approve-plan", owner: true };
    case "plan-rejected":
      return { label: "Plan again", href: ws, key: "replan", owner: true };
    case "searching":
      return { label: r.liveWait ? "Searching live · about a minute" : r.skillsReady ? `Scout is searching · ${r.found} found` : "Scout is building the checklist", href: ws, key: "wait", busy: true, owner: false };
    case "verifying":
      return { label: `Proof is checking claims · ${Object.keys(r.verify).length} of ${r.candidates.length}`, href: ws, key: "wait", busy: true, owner: false };
    case "shortlist":
      return { label: "Next: Work test", href: ws, key: "go-test", owner: true };
    case "test-notes":
      return { label: "Format with Scout", href: wt, key: "format", owner: true };
    case "test-formatting":
      return { label: "Scout is formatting", href: wt, key: "wait", busy: true, owner: false };
    case "test-ready":
      return { label: r.test.picked.length ? `Send test to ${r.test.picked.length}` : "Pick at least one candidate", href: wt, key: "send-test", owner: true };
    case "test-out":
      return { label: "Track on the Hiring Board", href: bd, key: "open-board", owner: true };
    case "graded":
      return { label: "Next: Hiring Board", href: wt, key: "to-board", owner: true };
    case "board": {
      const passed = [...r.test.recipients].sort((a, b) => (b.review?.score ?? b.grade?.score ?? 0) - (a.review?.score ?? a.grade?.score ?? 0))[0];
      const c = candidateById(passed?.id ?? top?.id ?? "");
      return { label: c ? `Schedule ${first(c.name)}'s technical round` : "Open the Hiring Board", href: bd, key: "open-board", owner: true };
    }
    case "interview": {
      const pick = r.interviewId ?? top?.id ?? "";
      const marks = getState().rounds[pick] ?? [];
      const tech = marks.find((x) => x.kind === "technical");
      const hr = marks.find((x) => x.kind === "hr");
      if (hr?.result === "pass") return { label: "Next: Offer", href: bd, key: "go-offer", owner: true };
      if (tech?.result === "pass") return { label: "Schedule the HR round", href: bd, key: "open-board", owner: true };
      return { label: "Rounds are on the Hiring Board", href: bd, key: "open-board", owner: true };
    }
    case "offer-review":
      return { label: "Approve offer", href: of, key: "approve-offer", owner: true };
    case "offer-drafting":
      return { label: "Captain is drafting the letter", href: of, key: "wait", busy: true, owner: false };
    default:
      return { label: "Start a new hire", href: "/app", key: "new", owner: true };
  }
}

export function runStatus(r: HireRun): { label: string; tone: "amber" | "brand" | "green" | "gray" } {
  if (r.seed) return { label: r.seed.status, tone: "green" };
  const n = nextAction(r);
  if (r.phase === "done") return { label: "Offer approved", tone: "green" };
  if (n.busy) return { label: "Running", tone: "brand" };
  if (n.key === "approve-plan" || n.key === "send-test" || n.key === "approve-offer") return { label: "Needs approval", tone: "amber" };
  return { label: "Your move", tone: "amber" };
}

export function runResult(r: HireRun): string {
  if (r.seed) return r.seed.result;
  const c = candidateById(r.offer?.candidateId ?? "");
  switch (r.phase) {
    case "planning":
      return "Captain is turning the request into a plan.";
    case "plan-review":
      return "The plan is ready and waiting for your approval.";
    case "plan-rejected":
      return "You sent the plan back. Nothing was searched or sent.";
    case "searching":
    case "verifying":
      return `${r.found} of ${r.candidates.length} candidates found so far.`;
    case "shortlist":
      return `Shortlist of ${r.candidates.length} is ready for the work test.`;
    case "test-notes":
    case "test-formatting":
      return "Work test is being written.";
    case "test-ready":
      return `Work test ready. ${r.test.picked.length} picked, waiting for you to send it.`;
    case "test-out":
      return `${r.test.recipients.filter((x) => x.status === "graded").length} of ${r.test.recipients.length} answers graded.`;
    case "graded":
    case "board":
      return `${r.test.recipients.filter((x) => (x.grade?.score ?? 0) >= PASS_MARK).length} passed the work test.`;
    case "interview":
      return `${candidateById(r.interviewId ?? "")?.name ?? "A candidate"} is in Interview.`;
    case "offer-review":
    case "offer-drafting":
      return `Offer for ${c?.name} at ${r.offer?.salary}.`;
    default:
      return `Offer approved for ${c?.name} at ${r.offer?.salary}. Letter drafted, not sent.`;
  }
}

export type DeskMood = "idle" | "working" | "needs" | "done";
export interface Desk {
  agent: "captain" | "scout" | "proof" | "rise";
  mood: DeskMood;
  status: string;
  doing: string;
  opening?: string;
  waitingOn: string;
  href?: string;
  action?: string;
  last?: RunEvent;
}

/** What each agent is doing right now, for which opening, and what it waits on. Derived from the active run only. */
export function desks(s: HireState): Desk[] {
  const r = activeRun(s);
  const last = (a: Actor) => {
    for (const x of s.runs) {
      const e = [...x.events].reverse().find((y) => y.by === a);
      if (e) return e;
    }
    return undefined;
  };
  const idle = (agent: Desk["agent"], waiting: string): Desk => ({ agent, mood: "idle", status: "Idle", doing: "Nothing right now.", waitingOn: waiting, last: last(agent) });
  if (!r || r.phase === "done") {
    return [
      { ...idle("captain", "A new request from you"), href: "/app", action: "New request" },
      idle("scout", "Captain's plan, after you approve it"),
      idle("proof", "Candidates from Scout"),
      { ...idle("rise", "A student to upload a resume"), href: "/app/student", action: "Open student flow" },
    ];
  }
  const opening = r.title;
  const ws = `/app/workspace/${r.id}`;
  const p = r.phase;
  const captain: Desk = (() => {
    if (p === "planning") return { agent: "captain", mood: "working", status: "Planning", doing: "Turning your request into a step by step plan.", opening, waitingOn: "Nothing. Plan in a few seconds.", href: ws, action: "Watch" };
    if (p === "plan-review") return { agent: "captain", mood: "needs", status: "Needs you", doing: "Holding the plan until you approve it.", opening, waitingOn: "Your approval of the plan", href: ws, action: "Review plan" };
    if (p === "plan-rejected") return { agent: "captain", mood: "needs", status: "Needs you", doing: "Paused after you sent the plan back.", opening, waitingOn: "Your changes, then Plan again", href: ws, action: "Open" };
    if (p === "test-ready") return { agent: "captain", mood: "needs", status: "Needs you", doing: "Holding the work test until you approve who gets it.", opening, waitingOn: "Your OK to send the test", href: `/app/work-test?run=${r.id}`, action: "Review and send" };
    if (p === "offer-review") return { agent: "captain", mood: "needs", status: "Needs you", doing: "Holding the offer until you approve it.", opening, waitingOn: "Your approval of the offer", href: `/app/offer?run=${r.id}`, action: "Review offer" };
    if (p === "offer-drafting") return { agent: "captain", mood: "working", status: "Drafting", doing: "Writing the offer letter you approved.", opening, waitingOn: "Nothing. Letter in a few seconds.", href: `/app/offer?run=${r.id}`, action: "Open" };
    if (p === "shortlist" || p === "graded" || p === "board" || p === "interview" || p === "test-notes")
      return { agent: "captain", mood: "needs", status: "Your move", doing: "Shortlist and results are ready for you.", opening, waitingOn: `You: ${nextAction(r).label.replace("Next: ", "go to ")}`, href: nextAction(r).href, action: "Open" };
    return { agent: "captain", mood: "idle", status: "Watching", doing: "Coordinating the crew on this hire.", opening, waitingOn: p === "test-out" ? "Candidates to submit answers" : "Scout and Proof to finish", href: ws, action: "Open" };
  })();
  const scout: Desk =
    p === "searching"
      ? { agent: "scout", mood: "working", status: "Searching", doing: r.skillsReady ? `Searching Crustdata and resumes. ${r.found} of ${r.candidates.length} found.` : "Building the skills checklist from your request.", opening, waitingOn: "Nothing. Working now.", href: ws, action: "Watch" }
      : p === "test-formatting"
        ? { agent: "scout", mood: "working", status: "Writing", doing: "Turning your notes into a clear work test.", opening, waitingOn: "Nothing. Working now.", href: `/app/work-test?run=${r.id}`, action: "Watch" }
        : p === "test-notes"
          ? { agent: "scout", mood: "idle", status: "Ready", doing: "Ready to format the work test.", opening, waitingOn: "Your notes for the work test", href: `/app/work-test?run=${r.id}`, action: "Write notes" }
          : p === "planning" || p === "plan-review" || p === "plan-rejected"
            ? { agent: "scout", mood: "idle", status: "Queued", doing: "Next in line to search.", opening, waitingOn: "Your approval of Captain's plan", last: last("scout") }
            : { agent: "scout", mood: "done", status: "Done", doing: `Found ${r.candidates.length} candidates${r.test.task ? " and wrote the work test" : ""}.`, opening, waitingOn: "Nothing", last: last("scout") };
  const graded = r.test.recipients.filter((x) => x.status === "graded").length;
  const proof: Desk =
    p === "verifying"
      ? { agent: "proof", mood: "working", status: "Checking", doing: `Checking claims with Olostep. ${Object.keys(r.verify).length} of ${r.candidates.length} done.`, opening, waitingOn: "Nothing. Working now.", href: ws, action: "Watch" }
      : p === "test-out"
        ? r.test.recipients.some((x) => x.status === "grading" || x.status === "submitted")
          ? { agent: "proof", mood: "working", status: "Grading", doing: `Grading answers blind. ${graded} of ${r.test.recipients.length} graded.`, opening, waitingOn: "Nothing. Working now.", href: `/app/work-test?run=${r.id}`, action: "Watch" }
          : { agent: "proof", mood: "idle", status: "Waiting", doing: "Ready to grade answers as they come in.", opening, waitingOn: "Candidates to submit the work test", href: `/app/work-test?run=${r.id}`, action: "Open" }
        : ["planning", "plan-review", "plan-rejected", "searching"].includes(p)
          ? { agent: "proof", mood: "idle", status: "Queued", doing: "Will check claims after Scout's search.", opening, waitingOn: p === "searching" ? "Scout's candidate list" : "Your approval of Captain's plan", last: last("proof") }
          : ["shortlist", "test-notes", "test-formatting", "test-ready"].includes(p)
            ? { agent: "proof", mood: "idle", status: "Waiting", doing: `Checked ${r.candidates.length} candidates. Will grade the work test next.`, opening, waitingOn: p === "test-ready" ? "Your OK to send the test" : "The work test to be written", last: last("proof") }
            : { agent: "proof", mood: "done", status: "Done", doing: `Graded ${graded} work tests blind.`, opening, waitingOn: "Nothing", last: last("proof") };
  return [captain, scout, proof, { ...idle("rise", "A student to upload a resume"), href: "/app/student", action: "Open student flow" }];
}

export function needsOwner(s: HireState): HireRun[] {
  return s.runs.filter((r) => !r.seed && r.phase !== "done" && nextAction(r).owner);
}
