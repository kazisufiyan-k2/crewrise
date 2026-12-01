"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, Download, FileText, FileUp, Loader2, ShieldCheck, RefreshCw, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import { AddButton, ctaClass, EntryCard, Field, fieldClass, fieldError, ProfileChecklist, textareaClass } from "@/components/student/ui";
import { cn } from "@/lib/utils";
import { downloadCv, getProfile, polishCv, runProof, saveProfile, signedIn, uploadCv, type Profile } from "@/lib/student-portal/client";
import { readResumeFile } from "@/lib/student/parse-file";
import { profileToResume } from "@/lib/student/profile-resume";
import { ResumePaper } from "@/components/student/resume-paper";
import { downloadResume } from "@/lib/student/download";

const emptyEdu = { school: "", degree: "", branch: "", year: "", cgpa: "" };
const MONTH = /^(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{4}$/i;
const HTTPS = /^https:\/\/[^\s.]+\.[^\s]+$/i;
const GH = /^https:\/\/(www\.)?github\.com\/[A-Za-z0-9_.-]+/i;
const LI = /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/.+/i;
const EXP_TYPES = ["Internship", "Full-time", "Part-time", "Freelance", "Apprenticeship"];
const MODES = ["Remote", "Hybrid", "On-site", "Any"];
const NOTICE = ["Immediate", "15 days", "2 weeks", "1 month", "2 months", "3 months"];
const LEVELS = ["Learning", "Working", "Strong"];

const SECTIONS = [
  ["profile-basics", "Basic details"],
  ["profile-education", "Education"],
  ["profile-experience", "Internships & experience"],
  ["profile-projects", "Projects"],
  ["profile-skills", "Skills"],
  ["profile-certifications", "Certifications"],
  ["profile-links", "Links"],
  ["profile-preferences", "Job preferences"],
  ["profile-cv", "CV"],
] as const;

function validate(p: Profile) {
  const e: Record<string, string> = {};
  const need = (key: string, v: string | undefined, msg = "This field is required") => {
    if (!(v || "").trim()) e[key] = msg;
  };
  need("name", p.name, "Enter your full name");
  need("headline", p.headline, "Add a one-line headline, e.g. “AI engineer · PyTorch”");
  need("city", p.city, "Add the city you live in");
  if (p.phone && !/^(\+?91)?[6-9]\d{9}$/.test(p.phone.replace(/[\s-]/g, ""))) e.phone = "Use a 10-digit Indian mobile number";
  const edu = { ...emptyEdu, ...p.education };
  if (Object.values(edu).some(Boolean)) {
    need("edu.school", edu.school, "Add your college");
    need("edu.degree", edu.degree, "Add your degree");
  }
  if (edu.year && !/^(19|20)\d{2}$/.test(edu.year.trim())) e["edu.year"] = "Use a 4-digit year, e.g. 2026";
  if (edu.cgpa && !(Number(edu.cgpa) >= 0 && Number(edu.cgpa) <= 10)) e["edu.cgpa"] = "CGPA should be between 0 and 10";
  (p.experience || []).forEach((x, i) => {
    need(`exp.${i}.company`, x.company, "Add the company");
    need(`exp.${i}.role`, x.role, "Add your role");
    need(`exp.${i}.start`, x.start, "Add a start month");
    if (x.start && !MONTH.test(x.start.trim())) e[`exp.${i}.start`] = "Use a month and year, e.g. Jun 2025";
    if (x.end && !/^present$/i.test(x.end.trim()) && !MONTH.test(x.end.trim())) e[`exp.${i}.end`] = "Use a month and year, or Present";
  });
  (p.projects || []).forEach((x, i) => {
    need(`proj.${i}.name`, x.name || x.title, "Name the project");
    need(`proj.${i}.tech`, x.tech, "List the main tech used");
    need(`proj.${i}.overview`, x.overview || x.description, "Say what it does in one line");
    if (!(x.github || "").trim()) e[`proj.${i}.github`] = "Add the GitHub link";
    else if (!GH.test(x.github!.trim())) e[`proj.${i}.github`] = "Must start with https://github.com/";
    if (x.live && !HTTPS.test(x.live.trim())) e[`proj.${i}.live`] = "Must start with https://";
  });
  (p.certifications || []).forEach((x, i) => {
    need(`cert.${i}.name`, x.name, "Add the certificate name");
    need(`cert.${i}.issuer`, x.issuer, "Add who issued it");
    if (x.year && !/^(19|20)\d{2}$/.test(x.year.trim())) e[`cert.${i}.year`] = "Use a 4-digit year";
  });
  if (p.github && !GH.test(p.github.trim())) e.github = "Must start with https://github.com/";
  if (p.linkedin && !LI.test(p.linkedin.trim())) e.linkedin = "Must be a https://linkedin.com/in/… link";
  if (p.portfolio && !HTTPS.test(p.portfolio.trim())) e.portfolio = "Must start with https://";
  if (!p.targets.some((t) => t.trim())) e.targets = "Add at least one role you want";
  return e;
}

function Section({ id, title, hint, done, children }: { id: string; title: string; hint: string; done?: boolean; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 rounded-2xl border border-line bg-white shadow-soft">
      <header className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h2 className="text-[15.5px] font-semibold text-ink">{title}</h2>
          <p className="mt-0.5 text-[12.5px] leading-snug text-subtle">{hint}</p>
        </div>
        {done !== undefined && (
          <span className={cn("inline-flex h-6 shrink-0 items-center gap-1 rounded-full px-2 text-[11px] font-semibold", done ? "bg-rise-soft text-[#13865c]" : "bg-ink/5 text-subtle")}>
            {done ? <><Check className="size-3" /> Done</> : "To do"}
          </span>
        )}
      </header>
      <div className="space-y-4 p-5">{children}</div>
    </section>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [saved, setSaved] = useState<Profile | null>(null);
  const [skill, setSkill] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [working, setWorking] = useState("");
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [attempted, setAttempted] = useState(false);

  useEffect(() => {
    if (!signedIn()) {
      router.replace("/student/login");
      return;
    }
    getProfile().then((p) => {
      setProfile(p);
      setSaved(p);
    }).catch((err) => setError(err.message));
  }, [router]);

  const errors = useMemo(() => (profile ? validate(profile) : {}), [profile]);
  const resume = useMemo(() => profileToResume(profile ?? { name: "" }), [profile]);
  const dirty = useMemo(() => {
    if (!profile || !saved) return false;
    const strip = (p: Profile) => JSON.stringify({ ...p, strength: undefined, tips: undefined, proof: undefined });
    return strip(profile) !== strip(saved);
  }, [profile, saved]);

  if (!profile) {
    return error ? (
      <div className="rounded-2xl border border-line bg-white px-6 py-10 text-center shadow-soft">
        <p className="text-[15px] font-semibold text-ink">Could not load your profile</p>
        <p className="mt-1 text-[13px] text-subtle">{error}</p>
        <Link href="/student/login" className={`${ctaClass} mt-4`}>Log in again</Link>
      </div>
    ) : (
      <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-ink/[0.05]" />)}</div>
    );
  }

  const err = (key: string) => (attempted || touched.has(key) ? errors[key] : undefined);
  const touch = (key: string) => setTouched((t) => (t.has(key) ? t : new Set(t).add(key)));
  const cls = (key: string, extra = fieldClass) => cn(extra, err(key) && fieldError);
  const bind = (key: string) => ({ onBlur: () => touch(key), "aria-invalid": Boolean(err(key)) || undefined, className: cls(key) });

  const set = (patch: Partial<Profile>) => setProfile({ ...profile, ...patch });
  const edu = { ...emptyEdu, ...profile.education };
  const exp = profile.experience || [];
  const projects = profile.projects || [];
  const certs = profile.certifications || [];
  const setExp = (i: number, patch: Partial<(typeof exp)[number]>) => set({ experience: exp.map((r, j) => (j === i ? { ...r, ...patch, dates: [patch.start ?? r.start, patch.end ?? r.end].filter(Boolean).join(" – ") } : r)) });
  const setProj = (i: number, patch: Partial<(typeof projects)[number]>) => set({ projects: projects.map((r, j) => (j === i ? { ...r, ...patch, link: patch.github ?? r.github ?? r.link } : r)) });
  const setCert = (i: number, patch: Partial<(typeof certs)[number]>) => set({ certifications: certs.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  const initials = profile.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase() || "").join("") || "ST";
  const items = profile.strength.items || [];
  const sectionDone = (id: string) => items.filter((i) => i.section === id).every((i) => i.done);

  const save = async () => {
    const count = Object.keys(errors).length;
    if (count) {
      setAttempted(true);
      toast.error(`Fix ${count} highlighted ${count === 1 ? "field" : "fields"} before saving`);
      requestAnimationFrame(() => document.querySelector("[aria-invalid=true]")?.scrollIntoView({ behavior: "smooth", block: "center" }));
      return;
    }
    setBusy(true);
    setError("");
    try {
      const clean = (list?: string[]) => (list || []).map((v) => v.trim()).filter(Boolean);
      const next = await saveProfile({ ...profile, targets: clean(profile.targets), languages: clean(profile.languages) });
      setProfile(next);
      setSaved(next);
      setTouched(new Set());
      setAttempted(false);
      window.dispatchEvent(new Event("rc-profile"));
      toast.success("Profile saved", { description: `Profile strength ${next.strength.score}%` });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Could not save.";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  const task = async (name: string, fn: () => Promise<void>) => {
    setWorking(name);
    try {
      await fn();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setWorking("");
    }
  };

  const addSkills = (raw: string) => {
    const next = raw.split(",").map((s) => s.trim()).filter(Boolean);
    if (next.length) set({ skills: [...new Set([...profile.skills, ...next])] });
    setSkill("");
  };

  return (
    <div data-testid="student-profile" className="space-y-5 pb-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.03em] text-ink">Your profile</h1>
          <p className="mt-1 text-[14px] text-subtle">This is what hiring teams see when you apply or turn on open to work.</p>
        </div>
        <Link href="/student#roles" className={ctaClass}>Find matching jobs</Link>
      </div>
      {profile.hiredRole && !profile.openToWork && (
        <p className="rounded-xl bg-rise-soft px-4 py-3 text-[13.5px] font-medium text-[#13865c]">You&apos;re hired as {profile.hiredRole}. Turn open to work back on when you want to be found again.</p>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-4">
          <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-soft">
            <span className="relative">
              <span className="grid size-16 place-items-center rounded-full bg-gradient-to-br from-rise to-[#13865c] text-[20px] font-semibold text-white">{initials}</span>
              {profile.openToWork && <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-1.5 text-[9.5px] font-bold uppercase tracking-wide text-[#13865c] shadow-soft ring-1 ring-rise/30">Open to work</span>}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[19px] font-semibold text-ink">{profile.name || "Your name"}</p>
              <p className="truncate text-[13.5px] text-ink-2">{profile.headline || "Add a headline below"}</p>
              <p className="mt-0.5 text-[12.5px] text-subtle">{[profile.city, profile.education?.school, profile.availability && `Notice: ${profile.availability}`].filter(Boolean).join(" · ")}</p>
            </div>
          </section>

          <Section id="profile-basics" title="Basic details" hint="Your name, the one line under it, and where you are." done={sectionDone("profile-basics")}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Full name" error={err("name")}><input {...bind("name")} value={profile.name} onChange={(e) => set({ name: e.target.value })} /></Field>
              <Field label="City" error={err("city")}><input {...bind("city")} value={profile.city} placeholder="Bengaluru" onChange={(e) => set({ city: e.target.value })} /></Field>
              <Field label="Headline" error={err("headline")} className="sm:col-span-2"><input {...bind("headline")} value={profile.headline || ""} placeholder="AI engineer · PyTorch and Hugging Face" maxLength={120} onChange={(e) => set({ headline: e.target.value })} /></Field>
              <Field label="WhatsApp number" optional error={err("phone")} hint="Shown to a company only after they shortlist you."><input {...bind("phone")} value={profile.phone || ""} placeholder="+91 98123 45670" inputMode="tel" onChange={(e) => set({ phone: e.target.value })} /></Field>
              <Field label="Languages" optional hint="Comma separated"><input className={fieldClass} value={(profile.languages || []).join(", ")} placeholder="English, Hindi" onChange={(e) => set({ languages: e.target.value.split(",").map((s) => s.trimStart()).filter((s, i, a) => s || i === a.length - 1) })} /></Field>
            </div>
            <Field label="Profile summary" hint={`${(profile.about || "").length}/600 · 2–3 lines. Recruiters read this first.`}>
              <textarea className={textareaClass} value={profile.about || ""} maxLength={600} placeholder="What you build, what you're good at, and the role you want." onChange={(e) => set({ about: e.target.value })} />
            </Field>
          </Section>

          <Section id="profile-education" title="Education" hint="Your highest or current degree." done={sectionDone("profile-education")}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="College" error={err("edu.school")} className="sm:col-span-2"><input {...bind("edu.school")} value={edu.school} onChange={(e) => set({ education: { ...edu, school: e.target.value } })} /></Field>
              <Field label="Degree" error={err("edu.degree")}><input {...bind("edu.degree")} value={edu.degree} placeholder="B.Tech" onChange={(e) => set({ education: { ...edu, degree: e.target.value } })} /></Field>
              <Field label="Branch" optional><input className={fieldClass} value={edu.branch} placeholder="Computer Science" onChange={(e) => set({ education: { ...edu, branch: e.target.value } })} /></Field>
              <Field label="Graduation year" error={err("edu.year")}><input {...bind("edu.year")} value={edu.year} inputMode="numeric" placeholder="2026" onChange={(e) => set({ education: { ...edu, year: e.target.value } })} /></Field>
              <Field label="CGPA" optional error={err("edu.cgpa")}><input {...bind("edu.cgpa")} value={edu.cgpa} inputMode="decimal" placeholder="8.6" onChange={(e) => set({ education: { ...edu, cgpa: e.target.value } })} /></Field>
            </div>
          </Section>

          <Section id="profile-experience" title="Internships & experience" hint="Internships, part-time work and jobs you actually did." done={sectionDone("profile-experience")}>
            {exp.map((row, i) => (
              <EntryCard key={i} title="Experience" index={i} onRemove={() => { set({ experience: exp.filter((_, j) => j !== i) }); toast("Experience removed", { description: "Save to keep this change." }); }}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Company" error={err(`exp.${i}.company`)}><input {...bind(`exp.${i}.company`)} value={row.company} onChange={(e) => setExp(i, { company: e.target.value })} /></Field>
                  <Field label="Role" error={err(`exp.${i}.role`)}><input {...bind(`exp.${i}.role`)} value={row.role} placeholder="Machine learning intern" onChange={(e) => setExp(i, { role: e.target.value })} /></Field>
                  <Field label="Type">
                    <select className={fieldClass} value={row.type || "Internship"} onChange={(e) => setExp(i, { type: e.target.value })}>
                      {[...new Set([...EXP_TYPES, row.type || "Internship"])].map((t) => <option key={t}>{t}</option>)}
                    </select>
                  </Field>
                  <Field label="Location" optional><input className={fieldClass} value={row.location || ""} placeholder="Bengaluru or Remote" onChange={(e) => setExp(i, { location: e.target.value })} /></Field>
                  <Field label="Start month" error={err(`exp.${i}.start`)}><input {...bind(`exp.${i}.start`)} value={row.start || ""} placeholder="Jun 2025" onChange={(e) => setExp(i, { start: e.target.value })} /></Field>
                  <Field label="End month" error={err(`exp.${i}.end`)} hint="Or type Present"><input {...bind(`exp.${i}.end`)} value={row.end || ""} placeholder="Present" onChange={(e) => setExp(i, { end: e.target.value })} /></Field>
                  <Field label="What you did" optional className="sm:col-span-2" hint="One point per line. Start with a verb and add a number if you can.">
                    <textarea className={textareaClass} value={row.description} placeholder="Built a retrieval demo over 4,000 notes…" onChange={(e) => setExp(i, { description: e.target.value })} />
                  </Field>
                </div>
              </EntryCard>
            ))}
            <AddButton onClick={() => set({ experience: [...exp, { company: "", role: "", type: "Internship", start: "", end: "Present", location: "", dates: "", description: "" }] })}>Add internship or job</AddButton>
          </Section>

          <Section id="profile-projects" title="Projects" hint="Things you built. Links must start with https://." done={sectionDone("profile-projects")}>
            {projects.map((row, i) => (
              <EntryCard key={i} title="Project" index={i} onRemove={() => { set({ projects: projects.filter((_, j) => j !== i) }); toast("Project removed", { description: "Save to keep this change." }); }}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="Project name" error={err(`proj.${i}.name`)}><input {...bind(`proj.${i}.name`)} value={row.name || row.title || ""} onChange={(e) => setProj(i, { name: e.target.value, title: e.target.value })} /></Field>
                  <Field label="Tech used" error={err(`proj.${i}.tech`)}><input {...bind(`proj.${i}.tech`)} value={row.tech} placeholder="Python, React" onChange={(e) => setProj(i, { tech: e.target.value })} /></Field>
                  <Field label="Overview" error={err(`proj.${i}.overview`)} className="sm:col-span-2"><input {...bind(`proj.${i}.overview`)} value={row.overview || row.description || ""} placeholder="What it does, in one line" onChange={(e) => setProj(i, { overview: e.target.value, description: e.target.value })} /></Field>
                  <Field label="GitHub URL" error={err(`proj.${i}.github`)}><input {...bind(`proj.${i}.github`)} value={row.github || ""} placeholder="https://github.com/you/project" onChange={(e) => setProj(i, { github: e.target.value })} /></Field>
                  <Field label="Live URL" optional error={err(`proj.${i}.live`)}><input {...bind(`proj.${i}.live`)} value={row.live || ""} placeholder="https://" onChange={(e) => setProj(i, { live: e.target.value })} /></Field>
                  <Field label="Dates" optional><input className={fieldClass} value={row.dates || ""} placeholder="2025" onChange={(e) => setProj(i, { dates: e.target.value })} /></Field>
                </div>
              </EntryCard>
            ))}
            <AddButton onClick={() => set({ projects: [...projects, { name: "", title: "", overview: "", description: "", tech: "", github: "", live: "", link: "", dates: "" }] })}>Add project</AddButton>
          </Section>

          <Section id="profile-skills" title="Skills" hint="Add at least 3. Set your level honestly. Rise never invents skills." done={sectionDone("profile-skills")}>
            {profile.skills.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {profile.skills.map((s) => (
                  <li key={s} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-rise/30 bg-rise-soft/50 pl-3 pr-1 text-[12.5px] font-medium text-ink">
                    {s}
                    <select aria-label={`${s} level`} className="rounded-full bg-white px-1.5 py-0.5 text-[11px] text-subtle outline-none ring-1 ring-line" value={(profile.skillLevels || {})[s] || "Working"} onChange={(e) => set({ skillLevels: { ...(profile.skillLevels || {}), [s]: e.target.value } })}>
                      {LEVELS.map((level) => <option key={level}>{level}</option>)}
                    </select>
                    <button type="button" aria-label={`Remove ${s}`} className="grid size-6 place-items-center rounded-full text-subtle transition hover:bg-bad/10 hover:text-bad" onClick={() => set({ skills: profile.skills.filter((x) => x !== s) })}><X className="size-3.5" /></button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-subtle">No skills yet.</p>
            )}
            <Field label="Add a skill" hint="Press Enter or comma to add. Paste a list separated by commas.">
              <div className="flex gap-2">
                <input className={fieldClass} value={skill} placeholder="e.g. Docker" onChange={(e) => setSkill(e.target.value)} onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === ",") {
                    e.preventDefault();
                    addSkills(skill);
                  }
                }} />
                <button type="button" className="inline-flex h-9 shrink-0 items-center rounded-xl border border-line bg-white px-3 text-[13px] font-medium text-ink transition hover:border-rise/40" onClick={() => addSkills(skill)}>Add</button>
              </div>
            </Field>
          </Section>

          <Section id="profile-certifications" title="Certifications" hint="Courses and certificates with a name and issuer." done={sectionDone("profile-certifications")}>
            {certs.map((row, i) => (
              <EntryCard key={i} title="Certification" index={i} onRemove={() => { set({ certifications: certs.filter((_, j) => j !== i) }); toast("Certification removed", { description: "Save to keep this change." }); }}>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Name" error={err(`cert.${i}.name`)}><input {...bind(`cert.${i}.name`)} value={row.name} onChange={(e) => setCert(i, { name: e.target.value })} /></Field>
                  <Field label="Issued by" error={err(`cert.${i}.issuer`)}><input {...bind(`cert.${i}.issuer`)} value={row.issuer} placeholder="Coursera" onChange={(e) => setCert(i, { issuer: e.target.value })} /></Field>
                  <Field label="Year" optional error={err(`cert.${i}.year`)}><input {...bind(`cert.${i}.year`)} value={row.year} inputMode="numeric" placeholder="2025" onChange={(e) => setCert(i, { year: e.target.value })} /></Field>
                </div>
              </EntryCard>
            ))}
            <AddButton onClick={() => set({ certifications: [...certs, { name: "", issuer: "", year: "" }] })}>Add certification</AddButton>
          </Section>

          <Section id="profile-links" title="Links" hint="Proof checks public GitHub. LinkedIn is stored as a link, never scraped." done={sectionDone("profile-links")}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="GitHub profile" error={err("github")}><input {...bind("github")} value={profile.github} placeholder="https://github.com/you" onChange={(e) => set({ github: e.target.value })} /></Field>
              <Field label="LinkedIn" optional error={err("linkedin")}><input {...bind("linkedin")} value={profile.linkedin} placeholder="https://linkedin.com/in/you" onChange={(e) => set({ linkedin: e.target.value })} /></Field>
              <Field label="Portfolio" optional error={err("portfolio")} className="sm:col-span-2"><input {...bind("portfolio")} value={profile.portfolio} placeholder="https://" onChange={(e) => set({ portfolio: e.target.value })} /></Field>
            </div>
            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-cream-2/40 px-3 py-2.5">
              <AgentAvatar agent="proof" size="sm" />
              <p className="min-w-0 flex-1 text-[13px] text-ink-2">{profile.proof ? <><b className="font-semibold text-ink">Proof: </b>{profile.proof.note}</> : "Proof can read your public GitHub and mark skills as verified."}</p>
              <button type="button" disabled={working === "proof" || !profile.github} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-white px-3 text-[12.5px] font-medium text-ink shadow-soft transition hover:border-rise/40 disabled:opacity-50" onClick={() => void task("proof", async () => { setProfile(await runProof()); toast.success("GitHub checked"); })}>
                {working === "proof" ? <Loader2 className="size-3.5 animate-spin" /> : <ShieldCheck className="size-3.5" />} Check GitHub
              </button>
            </div>
          </Section>

          <Section id="profile-preferences" title="Job preferences" hint="Used to match you with roles and shown to recruiters." done={sectionDone("profile-preferences")}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Roles you want" error={err("targets")} hint="Comma separated" className="sm:col-span-2"><input {...bind("targets")} value={profile.targets.join(", ")} placeholder="AI engineer, ML engineer" onChange={(e) => set({ targets: e.target.value.split(",").map((s) => s.trimStart()).filter((s, i, a) => s || i === a.length - 1) })} /></Field>
              <Field label="Work mode">
                <select className={fieldClass} value={profile.workMode || "Any"} onChange={(e) => set({ workMode: e.target.value })}>
                  {MODES.map((m) => <option key={m}>{m}</option>)}
                </select>
              </Field>
              <Field label="Notice period / availability">
                <input className={fieldClass} list="notice-options" value={profile.availability} placeholder="Immediate" onChange={(e) => set({ availability: e.target.value })} />
                <datalist id="notice-options">{NOTICE.map((n) => <option key={n} value={n} />)}</datalist>
              </Field>
              <Field label="Expected salary" optional><input className={fieldClass} value={profile.salary} placeholder="6-8 LPA" onChange={(e) => set({ salary: e.target.value })} /></Field>
            </div>
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-line px-4 py-3">
              <span>
                <span className="block text-[13.5px] font-semibold text-ink">Open to work</span>
                <span className="block text-[12px] text-subtle">Hiring teams on RiseCrew can find you and invite you to apply.</span>
              </span>
              <input type="checkbox" className="peer sr-only" checked={profile.openToWork} onChange={(e) => set({ openToWork: e.target.checked })} />
              <span className="relative h-6 w-11 shrink-0 rounded-full bg-ink/15 transition after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-rise peer-checked:after:translate-x-5" />
            </label>
          </Section>

          <Section id="profile-cv" title="CV" hint="A Word file keeps its styles. A PDF cannot be edited in place." done={sectionDone("profile-cv")}>
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-line bg-cream-2/30 px-4 py-4 text-[13px] transition hover:border-rise/50">
              <span className="grid size-9 place-items-center rounded-lg bg-white shadow-soft"><FileUp className="size-4 text-[#13865c]" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-ink">{working === "upload" ? "Reading your CV…" : profile.cvName || (profile.cvText ? "CV on file" : "Upload your CV")}</span>
                <span className="block text-[12px] text-subtle">PDF or Word, up to 1 MB. Click to replace.</span>
              </span>
              <input type="file" accept=".pdf,.docx,application/pdf" className="sr-only" onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                void task("upload", async () => {
                  const cvText = await readResumeFile(file, { minChars: 8 });
                  const bytes = new Uint8Array(await file.arrayBuffer());
                  let bin = "";
                  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
                  const next = await uploadCv({ name: file.name, kind: file.name.toLowerCase().endsWith(".pdf") ? "pdf" : "docx", text: cvText, fileBase64: btoa(bin) });
                  setProfile(next);
                  setSaved(next);
                  toast.success("CV uploaded");
                });
              }} />
            </label>
            {profile.cvNote && <p className="text-[12.5px] text-subtle">{profile.cvNote}</p>}
            <div className="overflow-hidden rounded-2xl border border-line bg-cream-2/30">
              <div className="flex flex-wrap items-center gap-2 border-b border-line bg-white px-4 py-2.5">
                <span className="mr-auto text-[12.5px] text-subtle">
                  <b className="font-semibold text-ink">Resume preview</b> · same as your PDF and Word
                </span>
                <button type="button" className={ctaClass} disabled={Boolean(working) || !resume.name} onClick={() => void task("pdf", async () => { await downloadResume(resume, "pdf"); toast.success("PDF downloaded"); })}>
                  {working === "pdf" ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />} PDF
                </button>
                <button type="button" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-[13px] font-medium text-ink shadow-soft transition hover:border-ink/20 disabled:opacity-50" disabled={Boolean(working) || !resume.name} onClick={() => void task("docx", async () => { await downloadResume(resume, "docx"); toast.success("Word file downloaded"); })}>
                  {working === "docx" ? <Loader2 className="size-4 animate-spin" /> : <FileText className="size-4" />} Word
                </button>
              </div>
              <div className="max-h-[30rem] overflow-auto p-3 sm:p-4">
                <ResumePaper resume={resume} className="mx-auto max-w-[640px]" />
              </div>
            </div>
            {profile.cvText && (
              <details className="rounded-xl border border-line bg-white px-3 py-2 text-[12.5px] text-ink-2">
                <summary className="cursor-pointer select-none font-medium text-ink">Text Rise read from your uploaded CV</summary>
                <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap font-sans">{profile.cvText}</pre>
              </details>
            )}
            <div className="flex flex-wrap gap-2">
              <button type="button" className="inline-flex h-9 items-center gap-1.5 rounded-full bg-rise-soft px-4 text-[13px] font-semibold text-[#13865c] transition hover:bg-rise/20 disabled:opacity-50" disabled={Boolean(working)} onClick={() => void task("polish", async () => { const next = await polishCv(); setProfile(next); setSaved(next); toast.success("Rise updated your CV"); })}>
                {working === "polish" ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />} Update CV with Rise
              </button>
              {profile.hasCv !== false && profile.cvName && !/\.txt$/i.test(profile.cvName) && (
                <button type="button" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-[13px] font-medium text-ink shadow-soft transition hover:border-ink/20 disabled:opacity-50" disabled={Boolean(working)} onClick={() => void task("download", async () => {
                  const file = await downloadCv();
                  if (!file.fileBase64) {
                    await downloadResume(resume, "pdf");
                    toast.success("PDF downloaded");
                    return;
                  }
                  const blob = new Blob([Uint8Array.from(atob(file.fileBase64), (c) => c.charCodeAt(0))], { type: /\.pdf$/i.test(file.name) ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a");
                  a.href = url;
                  a.download = file.name || "cv.docx";
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(url), 2000);
                })}>
                  <FileUp className="size-4 rotate-180" /> My uploaded file
                </button>
              )}
              <Link href="/student/cv" className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-[#13865c] hover:underline">
                <RefreshCw className="size-4" /> Match CV to a job
              </Link>
            </div>
          </Section>
          {error && <p className="text-[13px] text-bad">{error}</p>}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <ProfileChecklist score={profile.strength.score} items={items} />
          <nav className="hidden rounded-2xl border border-line bg-white p-2 shadow-soft lg:block" aria-label="Profile sections">
            {SECTIONS.map(([id, label]) => (
              <a key={id} href={`#${id}`} className="flex items-center justify-between rounded-lg px-3 py-2 text-[13px] text-ink-2 transition hover:bg-cream-2/60 hover:text-ink">
                {label}
                {sectionDone(id) ? <Check className="size-3.5 text-rise" /> : <span className="size-1.5 rounded-full bg-warn" />}
              </a>
            ))}
          </nav>
        </aside>
      </div>

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap items-center justify-end gap-2 border-t border-line bg-white/95 px-4 py-3 backdrop-blur md:-mx-8 md:px-8" data-testid="profile-footer">
        <p className="mr-auto text-[12.5px] text-subtle">
          {Object.keys(errors).length > 0 && attempted ? (
            <span className="font-medium text-bad">{Object.keys(errors).length} {Object.keys(errors).length === 1 ? "field needs" : "fields need"} attention</span>
          ) : dirty ? (
            <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-warn" /> Unsaved changes</span>
          ) : (
            <span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-rise" /> All changes saved</span>
          )}
        </p>
        <button type="button" className="inline-flex h-9 items-center rounded-full border border-line bg-white px-4 text-[13.5px] font-medium text-ink shadow-soft transition hover:border-ink/25 disabled:opacity-50" disabled={busy || !dirty} onClick={() => { if (saved) setProfile(saved); setTouched(new Set()); setAttempted(false); }}>
          Discard
        </button>
        <button type="button" className={cn(ctaClass, "min-w-[132px]")} disabled={busy} onClick={() => void save()}>
          {busy ? <><Loader2 className="size-4 animate-spin" /> Saving…</> : "Save changes"}
        </button>
      </div>
    </div>
  );
}
