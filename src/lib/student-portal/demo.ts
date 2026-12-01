import type { BoardStage, Candidate } from "../types";

export interface DemoStudent {
  id: string;
  email: string;
  name: string;
  password: string;
  skills: string[];
  github: string;
  linkedin: string;
  portfolio: string;
  targets: string[];
  city: string;
  availability: string;
  salary: string;
  openToWork: boolean;
  cvText: string;
  headline?: string;
  about?: string;
  phone?: string;
  education?: { school: string; degree: string; branch: string; year: string; cgpa: string };
  experience?: { company: string; role: string; dates: string; description: string; type?: string; start?: string; end?: string; location?: string }[];
  projects?: { title: string; link: string; tech: string; description: string; name?: string; overview?: string; github?: string; live?: string; dates?: string }[];
  certifications?: { name: string; issuer: string; year: string }[];
  languages?: string[];
  cvName?: string;
  cvKind?: string;
  cvNote?: string;
  hiredRole?: string;
  proof: { ok: boolean; note: string; skills: { name: string; evidence: string }[] } | null;
}

export interface DemoApp {
  id: string;
  studentId: string;
  openingId: string;
  candidateId: string;
  role: string;
  status: string;
  events: { status: string; label: string; at: string }[];
  score?: number;
  review?: string;
  letter?: string;
  decision?: string;
  submitToken?: string;
}

const KEY = "risecrew-student-v1";

export const SEED: DemoStudent[] = [
  { id: "stu-aarav", email: "aarav.shah@example.com", password: "demo1234", name: "Aarav Shah", city: "Bengaluru", targets: ["AI engineer"], skills: ["Python", "PyTorch"], github: "https://github.com/huggingface", linkedin: "", portfolio: "", availability: "2 weeks", salary: "18-24 LPA", openToWork: true, cvText: "Aarav Shah Python PyTorch", proof: null },
  { id: "stu-neha", email: "neha.kapoor@example.com", password: "demo1234", name: "Neha Kapoor", city: "Pune", targets: ["Frontend developer"], skills: ["React", "TypeScript"], github: "https://github.com/vercel", linkedin: "", portfolio: "", availability: "Immediate", salary: "12-18 LPA", openToWork: true, cvText: "Neha Kapoor React TypeScript", proof: null },
  { id: "stu-imran", email: "imran.qureshi@example.com", password: "demo1234", name: "Imran Qureshi", city: "Surat", targets: ["Accountant"], skills: ["Tally Prime", "GST"], github: "", linkedin: "", portfolio: "", availability: "30 days", salary: "25-30k / month", openToWork: true, cvText: "Imran Qureshi Tally GST", proof: null },
  { id: "stu-diya", email: "diya.menon@example.com", password: "demo1234", name: "Diya Menon", city: "Mumbai", targets: ["UI designer"], skills: ["Figma"], github: "https://github.com/figma", linkedin: "", portfolio: "", availability: "1 month", salary: "", openToWork: true, cvText: "Diya Menon Figma", proof: null },
];

interface Bag {
  students: DemoStudent[];
  session: string | null;
  apps: DemoApp[];
  notices: { id: string; studentId: string; text: string; at: string }[];
}

function blank(): Bag {
  return { students: SEED.map((s) => ({ ...s, skills: [...s.skills], targets: [...s.targets] })), session: null, apps: [], notices: [] };
}

export function loadBag(): Bag {
  if (typeof window === "undefined") return blank();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return blank();
    const parsed = JSON.parse(raw) as Bag;
    if (!parsed.students?.length) return blank();
    return parsed;
  } catch {
    return blank();
  }
}

function save(bag: Bag) {
  if (typeof window === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify(bag));
}

export function currentStudent(): DemoStudent | null {
  const bag = loadBag();
  return bag.students.find((s) => s.id === bag.session) ?? null;
}

export function loginDemo(email: string, password: string): string | null {
  const bag = loadBag();
  const stu = bag.students.find((s) => s.email === email.trim().toLowerCase() && s.password === password);
  if (!stu) return null;
  bag.session = stu.id;
  save(bag);
  document.cookie = "rc_role=student; path=/; max-age=1209600";
  return stu.id;
}

export function signupDemo(input: { name: string; email: string; password: string }): string | null {
  const bag = loadBag();
  if (bag.students.some((s) => s.email === input.email.trim().toLowerCase())) return null;
  const id = `stu-${Date.now().toString(36)}`;
  bag.students.push({
    id, email: input.email.trim().toLowerCase(), password: input.password, name: input.name.trim(),
    skills: [], github: "", linkedin: "", portfolio: "", targets: [], city: "", availability: "", salary: "",
    openToWork: false, cvText: "", proof: null,
  });
  bag.session = id;
  save(bag);
  document.cookie = "rc_role=student; path=/; max-age=1209600";
  return id;
}

export function saveDemoProfile(patch: Partial<DemoStudent>) {
  const bag = loadBag();
  bag.students = bag.students.map((s) => (s.id === bag.session ? { ...s, ...patch, id: s.id, email: s.email } : s));
  save(bag);
}

export function logoutDemo() {
  const bag = loadBag();
  bag.session = null;
  save(bag);
  document.cookie = "rc_role=; path=/; max-age=0";
}

function family(text: string) {
  const t = text.toLowerCase();
  if (/account|tally|gst/.test(t)) return "accounts";
  if (/design|figma|ui|ux/.test(t)) return "design";
  if (/front|react|css/.test(t)) return "frontend";
  if (/market|seo|ads/.test(t)) return "marketing";
  return "software";
}

export function asCandidate(stu: DemoStudent, openingId: string): Candidate {
  const parts = stu.name.split(" ");
  return {
    id: `reg-${stu.id}`,
    name: stu.name,
    initials: (parts[0][0] + parts[parts.length - 1][0]).toUpperCase(),
    city: stu.city,
    headline: stu.targets[0] || "Open to work",
    experience: "RiseCrew profile",
    match: 78,
    blindScore: 74,
    stage: "sourced",
    source: "RiseCrew",
    badges: loadBag().apps.some((a) => a.studentId === stu.id && a.status !== "joined" && a.status !== "rejected")
      ? ["RiseCrew registered", "In process"]
      : ["RiseCrew registered"],
    skills: stu.skills,
    why: [{ kind: "info", text: "Registered on RiseCrew and open to work" }],
    claims: [],
    evidence: [],
    timeline: [],
    hue: 200,
    github: stu.github || undefined,
    linkedin: stu.linkedin || undefined,
    whatsapp: stu.phone || undefined,
    cv: stu.portfolio || undefined,
    jobId: openingId,
  } as Candidate;
}

export function studentsForRole(role: string): DemoStudent[] {
  const fam = family(role);
  return loadBag().students.filter((s) => s.openToWork && family(s.targets.join(" ")) === fam);
}

const STAGE_LABEL: Partial<Record<BoardStage, [string, string]>> = {
  sourced: ["shortlisted", "Shortlisted"],
  "test-sent": ["test_sent", "Task sent"],
  worktest: ["test_sent", "Task sent"],
  submitted: ["under_review", "Under review"],
  "ai-reviewed": ["under_review", "Under review"],
  verified: ["under_review", "Under review"],
  technical: ["technical", "Technical round"],
  interview: ["technical", "Technical round"],
  hr: ["hr", "HR round"],
  offer: ["offer", "Offer"],
  joined: ["joined", "Joined"],
};

export function ensureDemoApp(stu: DemoStudent, openingId: string, role: string) {
  const bag = loadBag();
  if (bag.apps.some((a) => a.studentId === stu.id && a.openingId === openingId)) return;
  bag.apps.unshift({
    id: `app-${stu.id}-${openingId}`,
    studentId: stu.id,
    openingId,
    candidateId: `reg-${stu.id}`,
    role,
    status: "shortlisted",
    events: [{ status: "shortlisted", label: "Shortlisted", at: new Date().toISOString() }],
  });
  save(bag);
}

export function noteDemoStage(candidateId: string, stage: BoardStage, at: number) {
  const mapped = STAGE_LABEL[stage];
  if (!mapped) return;
  const bag = loadBag();
  const app = bag.apps.find((a) => a.candidateId === candidateId);
  if (!app || app.status === mapped[0]) return;
  app.status = mapped[0];
  app.events.push({ status: mapped[0], label: mapped[1], at: new Date(at).toISOString() });
  bag.notices.unshift({ id: `n-${at}`, studentId: app.studentId, text: `${app.role}: ${mapped[1]}`, at: new Date(at).toISOString() });
  save(bag);
}

export function demoApps(): DemoApp[] {
  const stu = currentStudent();
  if (!stu) return [];
  return loadBag().apps.filter((a) => a.studentId === stu.id);
}

export function setDemoDecision(appId: string, decision: "accept" | "decline") {
  const bag = loadBag();
  const app = bag.apps.find((a) => a.id === appId);
  if (!app) return null;
  app.decision = decision;
  app.status = decision === "accept" ? "joined" : "rejected";
  app.events.push({ status: app.status, label: decision === "accept" ? "Joined" : "Offer declined", at: new Date().toISOString() });
  if (decision === "accept") {
    const stu = bag.students.find((s) => s.id === app.studentId);
    if (stu) {
      stu.openToWork = false;
      stu.hiredRole = app.role;
    }
  }
  save(bag);
  return app;
}
