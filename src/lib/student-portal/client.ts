import { apiReachable, isLiveApi, isNetworkError, markApiOffline } from "../api";
import {
  currentStudent,
  demoApps,
  loadBag,
  loginDemo,
  logoutDemo,
  saveDemoProfile,
  setDemoDecision,
  signupDemo,
  type DemoApp,
  type DemoStudent,
} from "./demo";

const API = process.env.NEXT_PUBLIC_API_URL || "";
const TOKEN = "risecrew-student-token";

export function token() {
  return typeof window === "undefined" ? "" : localStorage.getItem(TOKEN) || "";
}

function setRoleCookie() {
  document.cookie = "rc_role=student; path=/; max-age=1209600";
}

/** Backend configured and answering. When it is down, every call below uses demo data. */
async function live() {
  return (await apiReachable()) && isLiveApi();
}

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}`, ...(init?.headers || {}) },
    });
  } catch (err) {
    if (isNetworkError(err)) {
      markApiOffline();
      throw new Error("The server is not reachable right now. Refresh to continue in demo mode.");
    }
    throw err;
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export async function signup(input: { name: string; email: string; password: string }) {
  const demo = () => {
    if (!signupDemo(input)) throw new Error("That email is already used.");
  };
  if (!(await live())) return demo();
  try {
    const data = await call<{ token: string }>("/auth/signup", { method: "POST", body: JSON.stringify({ ...input, role: "student" }) });
    localStorage.setItem(TOKEN, data.token);
    setRoleCookie();
  } catch (err) {
    if (!isLiveApi()) return demo();
    throw err;
  }
}

export async function login(email: string, password: string) {
  const demo = () => {
    if (!loginDemo(email, password)) throw new Error("Email or password is wrong.");
  };
  if (!(await live())) return demo();
  try {
    const data = await call<{ token: string }>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
    localStorage.setItem(TOKEN, data.token);
    setRoleCookie();
  } catch (err) {
    // Backend dropped mid-request: the seeded demo accounts still work locally.
    if (!isLiveApi()) return demo();
    throw err;
  }
}

export function logout() {
  localStorage.removeItem(TOKEN);
  document.cookie = "rc_role=; path=/; max-age=0";
  logoutDemo();
}

export function signedIn() {
  // Before the health probe settles, accept either session so a refresh never bounces to login.
  return isLiveApi() ? Boolean(token() || currentStudent()) : Boolean(currentStudent());
}

export interface Edu { school: string; degree: string; branch: string; year: string; cgpa: string }
export interface Gig { company: string; role: string; dates: string; description: string; type?: string; start?: string; end?: string; location?: string }
export interface Project { title: string; link: string; tech: string; description: string; name?: string; overview?: string; github?: string; live?: string; dates?: string }
export interface Cert { name: string; issuer: string; year: string }

export interface Profile {
  name: string;
  email?: string;
  skills: string[];
  github: string;
  linkedin: string;
  portfolio: string;
  targets: string[];
  city: string;
  availability: string;
  salary: string;
  openToWork: boolean;
  headline?: string;
  workMode?: string;
  about?: string;
  phone?: string;
  education?: Edu;
  experience?: Gig[];
  projects?: Project[];
  certifications?: Cert[];
  languages?: string[];
  cvText: string;
  cvName?: string;
  cvKind?: string;
  cvNote?: string;
  hasCv?: boolean;
  tips?: string[];
  hiredRole?: string;
  proof: { ok: boolean; note: string; skills: { name: string; evidence: string }[] } | null;
  strength: { score: number; next: string; items?: { label: string; done: boolean; section?: string }[] };
  savedRoles?: string[];
  skillLevels?: Record<string, string>;
}

export async function getProfile(): Promise<Profile> {
  if (!(await live())) {
    const stu = currentStudent();
    if (!stu) throw new Error("Login required.");
    return toProfile(stu);
  }
  return call("/student-portal/profile");
}

export async function saveProfile(patch: Partial<Profile>) {
  if (!(await live())) {
    saveDemoProfile(patch as Partial<DemoStudent>);
    return getProfile();
  }
  return call<Profile>("/student-portal/profile", { method: "PUT", body: JSON.stringify(patch) });
}

export async function runProof(): Promise<Profile> {
  if (!(await live())) {
    const stu = currentStudent();
    if (!stu) throw new Error("Login required.");
    const proof = await proofInBrowser(stu.github);
    saveDemoProfile({ proof });
    return getProfile();
  }
  return call("/student-portal/proof", { method: "POST" });
}

/** Naukri-style profile strength. Same checks as backend/app/student_portal.py strength(). */
export function strengthOf(stu: Partial<DemoStudent>) {
  const edu = stu.education;
  const checks: [boolean, string, string][] = [
    [Boolean(stu.name), "Add your name", "profile-basics"],
    [Boolean(stu.headline), "Add a headline", "profile-basics"],
    [(stu.about || "").length >= 30, "Write a short summary", "profile-basics"],
    [Boolean(stu.city), "Add your city", "profile-basics"],
    [Boolean(stu.phone), "Add a WhatsApp number", "profile-basics"],
    [Boolean(edu?.school && edu?.degree), "Add your education", "profile-education"],
    [Boolean(stu.experience?.some((e) => e.company && e.role)), "Add an internship or job", "profile-experience"],
    [Boolean(stu.projects?.some((p) => p.name || p.title)), "Add a project", "profile-projects"],
    [(stu.skills || []).length >= 3, "Add at least 3 skills", "profile-skills"],
    [Boolean(stu.certifications?.some((c) => c.name)), "Add a certification", "profile-certifications"],
    [Boolean(stu.github), "Add a public GitHub link", "profile-links"],
    [Boolean(stu.linkedin), "Add a LinkedIn link", "profile-links"],
    [(stu.cvText || "").length > 40, "Upload your CV", "profile-cv"],
    [Boolean(stu.targets?.length), "Add a target role", "profile-preferences"],
    [Boolean(stu.availability), "Add your notice period", "profile-preferences"],
    [Boolean(stu.openToWork), "Turn on open to work", "profile-preferences"],
  ];
  const done = checks.filter(([ok]) => ok).length;
  const items = checks.map(([ok, label, section]) => ({ label, done: ok, section }));
  const next = items.find((i) => !i.done)?.label || "Profile is ready for matching";
  return { score: Math.round((100 * done) / checks.length), next, items };
}

function toProfile(stu: DemoStudent): Profile {
  return { ...stu, strength: strengthOf(stu), proof: stu.proof, tips: [] };
}

export async function uploadCv(input: { name: string; kind: string; text: string; fileBase64: string }) {
  if (!(await live())) {
    saveDemoProfile({ cvText: input.text, cvName: input.name, cvKind: input.kind, cvNote: input.kind === "pdf" ? "A PDF cannot be edited in place. Rise keeps your wording in the preview." : "Original file saved." });
    if (typeof window !== "undefined") localStorage.setItem("risecrew-cv-file", input.fileBase64);
    return getProfile();
  }
  return call<Profile>("/student-portal/cv", { method: "POST", body: JSON.stringify(input) });
}

export async function polishCv(skill = "") {
  if (!(await live())) {
    const stu = currentStudent();
    if (!stu) throw new Error("Login required.");
    const skills = skill && !stu.skills.includes(skill) ? [...stu.skills, skill] : stu.skills;
    const extra = skills.filter((s) => !stu.cvText.toLowerCase().includes(s.toLowerCase()));
    const cvText = extra.length ? `${stu.cvText}\nSkills: ${skills.join(", ")}` : stu.cvText;
    saveDemoProfile({ skills, cvText, cvNote: "Demo mode updates the text. With the API, Rise edits a Word file in place and keeps its styles." });
    return getProfile();
  }
  return call<Profile>("/student-portal/cv/polish", { method: "POST", body: JSON.stringify({ skill }) });
}

export async function downloadCv(): Promise<{ name: string; kind: string; note: string; text: string; fileBase64: string }> {
  if (!(await live())) {
    const stu = currentStudent();
    return { name: stu?.cvName || "cv", kind: stu?.cvKind || "text", note: stu?.cvNote || "", text: stu?.cvText || "", fileBase64: localStorage.getItem("risecrew-cv-file") || "" };
  }
  return call("/student-portal/cv");
}

async function proofInBrowser(url: string) {
  const match = (url || "").match(/github\.com\/([A-Za-z0-9_.-]+)/);
  if (!match) return { ok: false, note: "No GitHub link yet. Add a public profile to verify skills.", skills: [] };
  const login = match[1];
  try {
    const res = await fetch(`https://api.github.com/users/${login}/repos?per_page=30&sort=updated&type=owner`, { headers: { Accept: "application/vnd.github+json" } });
    if (res.status === 404) return { ok: false, note: `GitHub user ${login} was not found.`, skills: [] };
    const repos = res.ok ? ((await res.json()) as { language?: string; pushed_at?: string }[]) : [];
    if (!repos.length) return { ok: false, note: "No public repositories. Private repositories are not visible to Proof.", skills: [] };
    const buckets: Record<string, string[]> = {};
    for (const repo of repos) {
      if (!repo.language) continue;
      buckets[repo.language] = buckets[repo.language] || [];
      if (repo.pushed_at) buckets[repo.language].push(repo.pushed_at);
    }
    const skills = Object.entries(buckets).slice(0, 8).map(([name, times]) => {
      const latest = times.sort().at(-1) || "";
      const days = latest ? Math.max(0, Math.round((Date.now() - Date.parse(latest)) / 86400000)) : 0;
      const when = days <= 0 ? "today" : days === 1 ? "1 day ago" : `${days} days ago`;
      return { name, evidence: `${name}, ${times.length} projects, last commit ${when}` };
    });
    if (!skills.length) return { ok: true, note: `Public repos for ${login} list no languages. Nothing else was added.`, skills: [] };
    return { ok: true, note: `Checked public GitHub for ${login}.`, skills };
  } catch {
    return { ok: false, note: "GitHub could not be reached. Nothing was invented.", skills: [] };
  }
}

export interface RoleMatch {
  jobId: string;
  title: string;
  location: string;
  match: number;
  missing: { skill: string; links: { title: string; url: string }[] }[];
  applied: boolean;
  company?: string;
  type?: string;
  salary?: string;
  posted?: string;
  skills?: { name: string; have: boolean }[];
}

const LEARN: Record<string, { title: string; url: string }[]> = {
  docker: [{ title: "Docker getting started", url: "https://docs.docker.com/get-started/" }],
  sql: [{ title: "SQLBolt", url: "https://sqlbolt.com/" }],
  python: [{ title: "Python tutorial", url: "https://docs.python.org/3/tutorial/" }],
  react: [{ title: "React learn", url: "https://react.dev/learn" }],
  typescript: [{ title: "TypeScript handbook", url: "https://www.typescriptlang.org/docs/handbook/intro.html" }],
  rag: [{ title: "Hugging Face RAG cookbook", url: "https://huggingface.co/learn/cookbook/en/rag_zephyr_langchain" }],
  "next.js": [{ title: "Next.js Learn", url: "https://nextjs.org/learn" }],
  accessibility: [{ title: "web.dev Accessibility", url: "https://web.dev/learn/accessibility" }],
  figma: [{ title: "Figma learn", url: "https://help.figma.com/hc/en-us/categories/360002051613" }],
  seo: [{ title: "Google SEO starter guide", url: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide" }],
  git: [{ title: "Pro Git book", url: "https://git-scm.com/book/en/v2" }],
  excel: [{ title: "Excel training", url: "https://support.microsoft.com/en-us/excel" }],
};

function learn(skill: string) {
  const key = Object.keys(LEARN).find((k) => skill.toLowerCase().includes(k));
  return key ? LEARN[key] : [{ title: "freeCodeCamp", url: "https://www.freecodecamp.org/" }];
}

export async function roles(): Promise<RoleMatch[]> {
  if (!(await live())) {
    const { OPENINGS } = await import("../mock/openings");
    const stu = currentStudent();
    if (!stu) return [];
    const applied = new Set(demoApps().map((a) => a.openingId));
    const { COMPANY } = await import("../mock/company");
    const has = (s: string) => stu.skills.some((h) => h.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(h.toLowerCase()));
    return OPENINGS.map((o) => {
      const missing = o.skills.filter((s) => !has(s));
      const pct = o.skills.length ? Math.round((100 * (o.skills.length - missing.length)) / o.skills.length) : 60;
      return {
        jobId: o.id,
        title: o.title,
        location: o.location,
        match: pct,
        missing: missing.slice(0, 3).map((skill) => ({ skill, links: learn(skill) })),
        applied: applied.has(o.id),
        company: COMPANY.name,
        type: o.type,
        salary: o.salary,
        posted: o.updated?.replace(/^Updated /, ""),
        skills: o.skills.map((name) => ({ name, have: has(name) })),
      };
    }).sort((a, b) => b.match - a.match);
  }
  return call("/student-portal/roles");
}

export async function apply(jobId: string) {
  if (!(await live())) {
    const { OPENINGS } = await import("../mock/openings");
    const { ensureDemoApp } = await import("./demo");
    const stu = currentStudent();
    const opening = OPENINGS.find((o) => o.id === jobId);
    if (!stu || !opening) throw new Error("That role is not open.");
    ensureDemoApp(stu, jobId, opening.title, "applied");
    const { getState, applyState, logMove } = await import("../hire/store");
    const run = getState().runs.find((r) => r.openingId === jobId && !r.seed);
    if (run && !run.candidates.some((c) => c.id === `reg-${stu.id}`)) {
      const { asCandidate } = await import("./demo");
      const cand = asCandidate(stu, jobId);
      applyState((s) => ({
        ...s,
        runs: s.runs.map((r) => (r.id === run.id ? { ...r, candidates: [...r.candidates, cand] } : r)),
      }));
      applyState((s) => logMove(s, cand.id, "sourced", "scout", "RiseCrew registered student applied", Date.now(), run.id, ["RiseCrew registered"]));
    }
    return;
  }
  await call("/student-portal/apply", { method: "POST", body: JSON.stringify({ jobId }) });
}

export interface Application {
  id: string;
  jobId: string;
  candidateId: string;
  role: string;
  status: string;
  events: { status: string; label: string; at: string }[];
  score?: number | null;
  review?: string;
  letter?: string;
  decision?: string | null;
  submitToken?: string;
  deadlineAt?: string;
}

export async function applications(): Promise<Application[]> {
  if (!(await live())) return demoApps().map(toApp);
  return call("/student-portal/applications");
}

function toApp(app: DemoApp): Application {
  return { ...app, jobId: app.openingId };
}

export async function decide(appId: string, decision: "accept" | "decline") {
  if (!(await live())) {
    const app = setDemoDecision(appId, decision);
    if (app && decision === "accept") {
      const { applyState, logMove } = await import("../hire/store");
      applyState((s) => logMove(s, app.candidateId, "joined", "owner", "Student accepted the offer", Date.now()));
    }
    return;
  }
  await call(`/student-portal/applications/${appId}/offer`, { method: "POST", body: JSON.stringify({ decision }) });
}

export async function withdraw(appId: string) {
  if (!(await live())) {
    const { withdrawDemo } = await import("./demo");
    if (!withdrawDemo(appId)) throw new Error("Application not found.");
    return;
  }
  await call(`/student-portal/applications/${appId}/withdraw`, { method: "POST" });
}

export interface Notice { id: string; text: string; at?: string; href?: string }

export function notices(): Notice[] {
  const stu = currentStudent();
  if (!stu || isLiveApi()) return [];
  return loadBag().notices.filter((n) => n.studentId === stu.id);
}

export async function liveNotices(): Promise<Notice[]> {
  if (!(await live())) return notices();
  return call("/student-portal/notifications");
}
