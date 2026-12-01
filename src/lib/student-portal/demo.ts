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
  workMode?: string;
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
  savedRoles?: string[];
  skillLevels?: Record<string, string>;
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
  deadlineAt?: string;
}

const KEY = "risecrew-student-v1";

const AARAV_CV = `Aarav Shah
AI engineer · Bengaluru

I build small model demos and retrieval tools in Python. Looking for an AI engineer role.

Education
B.Tech, Computer Science, Riverside Institute of Technology, 2026

Experience
Machine learning intern, Northwind Labs, Bengaluru — Jun 2025 to Aug 2025
Built a retrieval demo over product notes with Python and PyTorch.

Projects
DocFinder — search over a folder of notes. Python, Hugging Face.
TicketSort — grouped support notes with a Hugging Face model.

Skills
Python (strong), PyTorch (strong), Hugging Face (working)`;

export const SEED: DemoStudent[] = [
  {
    id: "stu-aarav",
    email: "aarav.shah@example.com",
    password: "demo1234",
    name: "Aarav Shah",
    city: "Bengaluru",
    targets: ["AI engineer"],
    skills: ["Python", "PyTorch", "Hugging Face"],
    skillLevels: { Python: "Strong", PyTorch: "Strong", "Hugging Face": "Working" },
    github: "https://github.com/huggingface",
    linkedin: "",
    portfolio: "https://example.com/aarav-shah",
    availability: "2 weeks",
    salary: "18-24 LPA",
    workMode: "Hybrid",
    openToWork: true,
    headline: "AI engineer · PyTorch and Hugging Face",
    about: "Final-year CS student who builds retrieval tools and small model demos in PyTorch. Just finished an ML internship at Northwind Labs and looking for an AI engineer role from June 2026.",
    phone: "+919812345670",
    education: { school: "Riverside Institute of Technology", degree: "B.Tech", branch: "Computer Science", year: "2026", cgpa: "8.6" },
    experience: [{
      company: "Northwind Labs",
      role: "Machine learning intern",
      type: "Internship",
      start: "Jun 2025",
      end: "Aug 2025",
      location: "Bengaluru",
      dates: "Jun 2025 – Aug 2025",
      description: "Built a retrieval demo over 4,000 product notes with Python and PyTorch.\nCut answer lookup time for the support team from minutes to seconds.",
    }, {
      company: "Campus AI Club",
      role: "Workshop lead",
      type: "Part-time",
      start: "Aug 2024",
      end: "Present",
      location: "Bengaluru",
      dates: "Aug 2024 – Present",
      description: "Ran 6 hands-on PyTorch workshops for 120+ juniors.",
    }],
    certifications: [
      { name: "Hugging Face NLP Course", issuer: "Hugging Face", year: "2025" },
      { name: "Deep Learning Specialization", issuer: "DeepLearning.AI", year: "2024" },
    ],
    projects: [
      {
        name: "DocFinder",
        title: "DocFinder",
        overview: "Search over a folder of notes.",
        description: "A small retrieval demo over product notes.",
        tech: "Python, Hugging Face",
        github: "https://github.com/huggingface/transformers",
        live: "https://huggingface.co",
        link: "https://github.com/huggingface/transformers",
        dates: "2025",
      },
      {
        name: "TicketSort",
        title: "TicketSort",
        overview: "Grouped support notes with a Hugging Face model.",
        description: "Classified short support notes into a few topics.",
        tech: "Python, PyTorch",
        github: "https://github.com/huggingface/datasets",
        link: "https://github.com/huggingface/datasets",
        dates: "2025",
      },
    ],
    languages: ["English", "Hindi", "Gujarati"],
    cvText: AARAV_CV,
    cvName: "Aarav-Shah-CV.txt",
    cvKind: "text",
    cvNote: "Demo CV loaded with the profile.",
    savedRoles: ["fe-remote"],
    proof: null,
  },
  { id: "stu-neha", email: "neha.kapoor@example.com", password: "demo1234", name: "Neha Kapoor", city: "Pune", targets: ["Frontend developer"], skills: ["React", "TypeScript"], github: "https://github.com/vercel", linkedin: "", portfolio: "", availability: "Immediate", salary: "12-18 LPA", openToWork: true, cvText: "Neha Kapoor React TypeScript", proof: null },
  { id: "stu-imran", email: "imran.qureshi@example.com", password: "demo1234", name: "Imran Qureshi", city: "Surat", targets: ["Accountant"], skills: ["Tally Prime", "GST"], github: "", linkedin: "", portfolio: "", availability: "30 days", salary: "25-30k / month", openToWork: true, cvText: "Imran Qureshi Tally GST", proof: null },
  { id: "stu-diya", email: "diya.menon@example.com", password: "demo1234", name: "Diya Menon", city: "Mumbai", targets: ["UI designer"], skills: ["Figma"], github: "https://github.com/figma", linkedin: "", portfolio: "", availability: "1 month", salary: "", openToWork: true, cvText: "Diya Menon Figma", proof: null },
];

interface Bag {
  students: DemoStudent[];
  session: string | null;
  apps: DemoApp[];
  notices: { id: string; studentId: string; text: string; at: string; href?: string }[];
}

const DAY = 86400000;
const ago = (days: number, hours = 0) => new Date(Date.now() - days * DAY - hours * 3600000).toISOString();
const ahead = (days: number) => new Date(Date.now() + days * DAY).toISOString();

/** Aarav's applications sit at different stages so every screen has something real to show. Dates are relative to login. */
function seedApps(): DemoApp[] {
  return [
    {
      id: "app-stu-aarav-ai-blr",
      studentId: "stu-aarav",
      openingId: "ai-blr",
      candidateId: "reg-stu-aarav",
      role: "AI Engineer",
      status: "technical",
      score: 82,
      review: "Clean retrieval pipeline and honest README. Evaluation could be stronger.",
      events: [
        { status: "applied", label: "Applied", at: ago(12) },
        { status: "test_sent", label: "Task sent", at: ago(10) },
        { status: "under_review", label: "Task submitted", at: ago(8) },
        { status: "technical", label: "Technical round scheduled", at: ago(2) },
      ],
    },
    {
      id: "app-stu-aarav-fe-remote",
      studentId: "stu-aarav",
      openingId: "fe-remote",
      candidateId: "reg-stu-aarav",
      role: "Frontend Developer",
      status: "test_sent",
      deadlineAt: ahead(2),
      events: [
        { status: "applied", label: "Applied", at: ago(5) },
        { status: "test_sent", label: "Task sent", at: ago(1, 3) },
      ],
    },
    {
      id: "app-stu-aarav-design-mum",
      studentId: "stu-aarav",
      openingId: "design-mum",
      candidateId: "reg-stu-aarav",
      role: "UI/UX Designer",
      status: "applied",
      events: [{ status: "applied", label: "Applied", at: ago(0, 20) }],
    },
  ];
}

function seedNotices(): Bag["notices"] {
  return [
    { id: "n-aarav-technical", studentId: "stu-aarav", text: "AI Engineer: your technical round is scheduled. Check the details.", at: ago(2), href: "/student/applications/app-stu-aarav-ai-blr" },
    { id: "n-aarav-task", studentId: "stu-aarav", text: "Frontend Developer: a work task was sent. Submit it before the deadline.", at: ago(1, 3), href: "/student/applications/app-stu-aarav-fe-remote" },
    { id: "n-aarav-applied", studentId: "stu-aarav", text: "UI/UX Designer: application sent. The hiring team will review it.", at: ago(0, 20), href: "/student/applications/app-stu-aarav-design-mum" },
    { id: "n-aarav-score", studentId: "stu-aarav", text: "AI Engineer: Proof reviewed your task. Score 82.", at: ago(8), href: "/student/applications/app-stu-aarav-ai-blr" },
  ];
}

/** Older notices start as read, so the demo shows both states. */
const SEEN_AT_LOGIN = ["n-aarav-score"];

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function blank(): Bag {
  return { students: SEED.map(clone), session: null, apps: seedApps(), notices: seedNotices() };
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
  const emailKey = email.trim().toLowerCase();
  const seed = SEED.find((s) => s.email === emailKey && s.password === password);
  if (seed) {
    const fresh = clone(seed);
    const idx = bag.students.findIndex((s) => s.id === fresh.id || s.email === fresh.email);
    if (idx >= 0) bag.students[idx] = fresh;
    else bag.students.push(fresh);
    bag.apps = [...bag.apps.filter((a) => a.studentId !== fresh.id), ...seedApps().filter((a) => a.studentId === fresh.id)];
    bag.notices = [...seedNotices().filter((n) => n.studentId === fresh.id), ...bag.notices.filter((n) => n.studentId !== fresh.id)];
    bag.session = fresh.id;
    save(bag);
    localStorage.setItem("risecrew-note-seen", JSON.stringify(SEEN_AT_LOGIN));
    document.cookie = "rc_role=student; path=/; max-age=1209600";
    return fresh.id;
  }
  const stu = bag.students.find((s) => s.email === emailKey && s.password === password);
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

export function ensureDemoApp(stu: DemoStudent, openingId: string, role: string, how: "applied" | "sourced" = "sourced") {
  const bag = loadBag();
  if (bag.apps.some((a) => a.studentId === stu.id && a.openingId === openingId)) return;
  bag.apps.unshift({
    id: `app-${stu.id}-${openingId}`,
    studentId: stu.id,
    openingId,
    candidateId: `reg-${stu.id}`,
    role,
    status: how === "applied" ? "applied" : "shortlisted",
    events: [{ status: how === "applied" ? "applied" : "shortlisted", label: how === "applied" ? "Applied" : "Shortlisted by Scout", at: new Date().toISOString() }],
  });
  const id = `app-${stu.id}-${openingId}`;
  bag.notices.unshift({
    id: `n-${id}-${Date.now()}`,
    studentId: stu.id,
    text: how === "applied" ? `${role}: application sent. The hiring team will review it.` : `${role}: Scout shortlisted your profile.`,
    at: new Date().toISOString(),
    href: `/student/applications/${id}`,
  });
  save(bag);
}

export function noteDemoStage(candidateId: string, stage: BoardStage, at: number) {
  const mapped = STAGE_LABEL[stage];
  if (!mapped) return;
  const bag = loadBag();
  const app = bag.apps.find((a) => a.candidateId === candidateId);
  if (!app || app.status === mapped[0]) return;
  // An application sitting in the first board column is still under review, not shortlisted.
  if (stage === "sourced" && app.status === "applied") return;
  app.status = mapped[0];
  app.events.push({ status: mapped[0], label: mapped[1], at: new Date(at).toISOString() });
  bag.notices.unshift({ id: `n-${at}`, studentId: app.studentId, text: `${app.role}: ${mapped[1]}`, at: new Date(at).toISOString(), href: `/student/applications/${app.id}` });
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

export function withdrawDemo(appId: string) {
  const bag = loadBag();
  const app = bag.apps.find((a) => a.id === appId);
  if (!app) return null;
  app.status = "withdrawn";
  app.events.push({ status: "withdrawn", label: "Withdrawn by you", at: new Date().toISOString() });
  bag.notices.unshift({ id: `n-${appId}-withdrawn`, studentId: app.studentId, text: `${app.role}: you withdrew this application.`, at: new Date().toISOString(), href: `/student/applications/${appId}` });
  save(bag);
  return app;
}
