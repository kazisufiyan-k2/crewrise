import { isLiveApi } from "../api";
import { OPENINGS } from "../mock/openings";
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

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token()}`, ...(init?.headers || {}) },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail || `Request failed (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export async function signup(input: { name: string; email: string; password: string }) {
  if (!isLiveApi()) {
    if (!signupDemo(input)) throw new Error("That email is already used.");
    return;
  }
  const data = await call<{ token: string }>("/auth/signup", { method: "POST", body: JSON.stringify({ ...input, role: "student" }) });
  localStorage.setItem(TOKEN, data.token);
  setRoleCookie();
}

export async function login(email: string, password: string) {
  if (!isLiveApi()) {
    if (!loginDemo(email, password)) throw new Error("Email or password is wrong.");
    return;
  }
  const data = await call<{ token: string }>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
  localStorage.setItem(TOKEN, data.token);
  setRoleCookie();
}

export function logout() {
  localStorage.removeItem(TOKEN);
  logoutDemo();
}

export function signedIn() {
  return isLiveApi() ? Boolean(token()) : Boolean(currentStudent());
}

export interface Edu { school: string; degree: string; branch: string; year: string; cgpa: string }
export interface Gig { company: string; role: string; dates: string; description: string; type?: string; start?: string; end?: string; location?: string }
export interface Project { title: string; link: string; tech: string; description: string; name?: string; overview?: string; github?: string; live?: string; dates?: string }
export interface Cert { name: string; issuer: string; year: string }

export interface Profile {
  name: string;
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
  strength: { score: number; next: string; items?: { label: string; done: boolean }[] };
  savedRoles?: string[];
  skillLevels?: Record<string, string>;
}

export async function getProfile(): Promise<Profile> {
  if (!isLiveApi()) {
    const stu = currentStudent();
    if (!stu) throw new Error("Login required.");
    return toProfile(stu);
  }
  return call("/student-portal/profile");
}

export async function saveProfile(patch: Partial<Profile>) {
  if (!isLiveApi()) {
    saveDemoProfile(patch as Partial<DemoStudent>);
    return getProfile();
  }
  return call<Profile>("/student-portal/profile", { method: "PUT", body: JSON.stringify(patch) });
}

export async function runProof(): Promise<Profile> {
  if (!isLiveApi()) {
    const stu = currentStudent();
    if (!stu) throw new Error("Login required.");
    const proof = await proofInBrowser(stu.github);
    saveDemoProfile({ proof });
    return getProfile();
  }
  return call("/student-portal/proof", { method: "POST" });
}

function hasSkill(have: string[], skill: string) {
  const needle = skill.toLowerCase();
  return have.some((name) => name.includes(needle) || needle.includes(name));
}

function toProfile(stu: DemoStudent): Profile {
  const checks = [stu.name, stu.cvText.length > 40, stu.skills.length, stu.github, stu.linkedin, stu.city, stu.targets.length, stu.availability, stu.openToWork];
  const labels = ["Add your name", "Upload a CV so skills can be read", "Add skills", "Add a public GitHub link", "Add a LinkedIn link", "Add your city", "Add a target role", "Add availability or notice period", "Turn on open to work"];
  const done = checks.filter(Boolean).length;
  const next = labels[checks.findIndex((ok) => !ok)] || "Profile is ready for matching";
  const items = labels.map((label, i) => ({ label, done: Boolean(checks[i]) }));
  const have = stu.skills.map((s) => s.toLowerCase());
  const aimed = stu.targets.join(" ").toLowerCase();
  const skillTips: string[] = [];
  const opening = OPENINGS.find((role) => role.title.toLowerCase().split(/[^a-z0-9]+/).some((word) => word.length > 3 && aimed.includes(word)));
  if (opening) {
    for (const skill of opening.skills) {
      if (hasSkill(have, skill)) continue;
      skillTips.push(`Add ${skill} if you have used it. It raises your match for ${opening.title}.`);
      if (skillTips.length >= 2) break;
    }
  }
  const tips = [...items.filter((item) => !item.done).map((item) => item.label), ...skillTips];
  return { ...stu, strength: { score: Math.round((100 * done) / checks.length), next, items }, proof: stu.proof, tips };
}

export async function uploadCv(input: { name: string; kind: string; text: string; fileBase64: string }) {
  if (!isLiveApi()) {
    saveDemoProfile({ cvText: input.text, cvName: input.name, cvKind: input.kind, cvNote: input.kind === "pdf" ? "A PDF cannot be edited in place. Rise keeps your wording in the preview." : "Original file saved." });
    if (typeof window !== "undefined") localStorage.setItem("risecrew-cv-file", input.fileBase64);
    return getProfile();
  }
  return call<Profile>("/student-portal/cv", { method: "POST", body: JSON.stringify(input) });
}

export async function polishCv(skill = "") {
  if (!isLiveApi()) {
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
  if (!isLiveApi()) {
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
}

const LEARN: Record<string, { title: string; url: string }[]> = {
  docker: [{ title: "Docker getting started", url: "https://docs.docker.com/get-started/" }],
  sql: [{ title: "SQLBolt", url: "https://sqlbolt.com/" }],
  python: [{ title: "Python tutorial", url: "https://docs.python.org/3/tutorial/" }],
  react: [{ title: "React learn", url: "https://react.dev/learn" }],
  typescript: [{ title: "TypeScript handbook", url: "https://www.typescriptlang.org/docs/handbook/intro.html" }],
};

function learn(skill: string) {
  const key = Object.keys(LEARN).find((k) => skill.toLowerCase().includes(k));
  return key ? LEARN[key] : [{ title: "freeCodeCamp", url: "https://www.freecodecamp.org/" }];
}

export async function roles(): Promise<RoleMatch[]> {
  if (!isLiveApi()) {
    const { OPENINGS } = await import("../mock/openings");
    const stu = currentStudent();
    if (!stu) return [];
    const applied = new Set(demoApps().map((a) => a.openingId));
    return OPENINGS.map((o) => {
      const missing = o.skills.filter((s) => !stu.skills.some((h) => h.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(h.toLowerCase())));
      const pct = o.skills.length ? Math.round((100 * (o.skills.length - missing.length)) / o.skills.length) : 60;
      return { jobId: o.id, title: o.title, location: o.location, match: pct, missing: missing.slice(0, 3).map((skill) => ({ skill, links: learn(skill) })), applied: applied.has(o.id) };
    }).sort((a, b) => b.match - a.match);
  }
  return call("/student-portal/roles");
}

export async function apply(jobId: string) {
  if (!isLiveApi()) {
    const { OPENINGS } = await import("../mock/openings");
    const { ensureDemoApp } = await import("./demo");
    const stu = currentStudent();
    const opening = OPENINGS.find((o) => o.id === jobId);
    if (!stu || !opening) throw new Error("That role is not open.");
    ensureDemoApp(stu, jobId, opening.title);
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
  if (!isLiveApi()) return demoApps().map(toApp);
  return call("/student-portal/applications");
}

function toApp(app: DemoApp): Application {
  return { ...app, jobId: app.openingId };
}

export async function decide(appId: string, decision: "accept" | "decline") {
  if (!isLiveApi()) {
    const app = setDemoDecision(appId, decision);
    if (app && decision === "accept") {
      const { applyState, logMove } = await import("../hire/store");
      applyState((s) => logMove(s, app.candidateId, "joined", "owner", "Student accepted the offer", Date.now()));
    }
    return;
  }
  await call(`/student-portal/applications/${appId}/offer`, { method: "POST", body: JSON.stringify({ decision }) });
}

export function notices() {
  const stu = currentStudent();
  if (!stu || isLiveApi()) return [] as { id: string; text: string }[];
  return loadBag().notices.filter((n) => n.studentId === stu.id);
}

export async function liveNotices(): Promise<{ id: string; text: string }[]> {
  if (!isLiveApi()) return notices();
  return call("/student-portal/notifications");
}
