"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp, X } from "lucide-react";
import { btn } from "@/components/app/btn";
import Link from "next/link";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import { Field, fieldClass, ProfileChecklist, RiseSuggests } from "@/components/student/ui";
import { toast } from "sonner";
import { downloadCv, getProfile, polishCv, runProof, saveProfile, signedIn, uploadCv, type Profile } from "@/lib/student-portal/client";
import { readResumeFile } from "@/lib/student/parse-file";

function Row({ id, title, hint, children }: { id?: string; title: string; hint: string; children: React.ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-24 gap-3 border-b border-line py-5 md:grid-cols-3">
      <div>
        <h2 className="text-[16px] font-semibold text-ink">{title}</h2>
        <p className="mt-1 text-[12.5px] leading-snug text-subtle">{hint}</p>
      </div>
      <div className="space-y-3 md:col-span-2">{children}</div>
    </section>
  );
}

const emptyEdu = { school: "", degree: "", branch: "", year: "", cgpa: "" };

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [saved, setSaved] = useState<Profile | null>(null);
  const [skill, setSkill] = useState("");
  const [cvName, setCvName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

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

  if (!profile) return <p className="text-[13px] text-subtle">{error || "Loading profile…"}</p>;

  const set = (patch: Partial<Profile>) => setProfile({ ...profile, ...patch });
  const edu = { ...emptyEdu, ...profile.education };
  const initials = profile.name.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || "").join("") || "ST";

  const save = async (extra?: Partial<Profile>) => {
    setBusy(true);
    setError("");
    try {
      const next = await saveProfile({ ...profile, ...extra });
      setProfile(next);
      setSaved(next);
      toast.success("Profile saved");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not save.";
      setError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-testid="student-profile" className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.03em] text-ink">Profile</h1>
        <p className="mt-1 text-[14px] text-subtle">What hiring teams see after you turn on open to work.</p>
        {profile.hiredRole && !profile.openToWork && (
          <p className="mt-2 text-[14px] font-medium text-ink">You&apos;re hired at {profile.hiredRole}. Turn open to work back on when you want to be found again.</p>
        )}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <ProfileChecklist score={profile.strength.score} items={profile.strength.items || []} />
        <RiseSuggests tips={profile.tips || []} />
      </div>
      <div className="rounded-xl border border-line bg-white px-5 shadow-soft">
      <Row id="profile-basics" title="Basics" hint="Your name and the one line that sits under it.">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-full bg-ink text-[12px] font-semibold text-white">{initials}</span>
          <span className="text-[12.5px] text-subtle">Initials stand in for a photo.</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name"><input className={fieldClass} value={profile.name} onChange={(e) => set({ name: e.target.value })} /></Field>
          <Field label="Headline"><input className={fieldClass} value={profile.headline || ""} onChange={(e) => set({ headline: e.target.value })} /></Field>
        </div>
        <Field label="About"><input className={fieldClass} value={profile.about || ""} onChange={(e) => set({ about: e.target.value })} /></Field>
      </Row>
      <Row title="Contact" hint="WhatsApp is shown to a company only after they shortlist you.">
        <Field label="WhatsApp"><input className={fieldClass} value={profile.phone || ""} placeholder="+91" onChange={(e) => set({ phone: e.target.value })} /></Field>
      </Row>
      <Row title="Education" hint="College, degree and the year you finish.">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="College"><input className={fieldClass} value={edu.school} onChange={(e) => set({ education: { ...edu, school: e.target.value } })} /></Field>
          <Field label="Degree"><input className={fieldClass} value={edu.degree} onChange={(e) => set({ education: { ...edu, degree: e.target.value } })} /></Field>
          <Field label="Branch"><input className={fieldClass} value={edu.branch} onChange={(e) => set({ education: { ...edu, branch: e.target.value } })} /></Field>
          <Field label="Graduation year"><input className={fieldClass} value={edu.year} onChange={(e) => set({ education: { ...edu, year: e.target.value } })} /></Field>
          <Field label="CGPA, optional"><input className={fieldClass} value={edu.cgpa} onChange={(e) => set({ education: { ...edu, cgpa: e.target.value } })} /></Field>
        </div>
      </Row>
      <Row title="Experience" hint="Internships and jobs you actually did. Bullets go in the description.">
        {(profile.experience || []).map((row, i) => (
          <div key={i} className="grid gap-2 border-b border-line pb-3 sm:grid-cols-2">
            <Field label="Company"><input className={fieldClass} value={row.company} onChange={(e) => { const experience = [...(profile.experience || [])]; experience[i] = { ...row, company: e.target.value }; set({ experience }); }} /></Field>
            <Field label="Role"><input className={fieldClass} value={row.role} onChange={(e) => { const experience = [...(profile.experience || [])]; experience[i] = { ...row, role: e.target.value }; set({ experience }); }} /></Field>
            <Field label="Type"><input className={fieldClass} value={row.type || ""} placeholder="Internship, full-time or freelance" onChange={(e) => { const experience = [...(profile.experience || [])]; experience[i] = { ...row, type: e.target.value }; set({ experience }); }} /></Field>
            <Field label="Location, optional"><input className={fieldClass} value={row.location || ""} onChange={(e) => { const experience = [...(profile.experience || [])]; experience[i] = { ...row, location: e.target.value }; set({ experience }); }} /></Field>
            <Field label="Start month"><input className={fieldClass} value={row.start || ""} placeholder="Jun 2025" onChange={(e) => { const experience = [...(profile.experience || [])]; experience[i] = { ...row, start: e.target.value }; set({ experience }); }} /></Field>
            <Field label="End month, or Present"><input className={fieldClass} value={row.end || ""} placeholder="Present" onChange={(e) => { const experience = [...(profile.experience || [])]; experience[i] = { ...row, end: e.target.value }; set({ experience }); }} /></Field>
            <Field label="What you did"><input className={fieldClass} value={row.description} placeholder="One bullet per line" onChange={(e) => { const experience = [...(profile.experience || [])]; experience[i] = { ...row, description: e.target.value }; set({ experience }); }} /></Field>
          </div>
        ))}
        <button type="button" className={btn.ghost} onClick={() => set({ experience: [...(profile.experience || []), { company: "", role: "", type: "Internship", start: "", end: "Present", location: "", dates: "", description: "" }] })}>Add internship</button>
      </Row>
      <Row title="Projects" hint="Name, a short overview, and links that start with https://.">
        {(profile.projects || []).map((row, i) => (
          <div key={i} className="grid gap-2 border-b border-line pb-3 sm:grid-cols-2">
            <Field label="Name"><input className={fieldClass} value={row.name || row.title || ""} onChange={(e) => { const projects = [...(profile.projects || [])]; projects[i] = { ...row, name: e.target.value, title: e.target.value }; set({ projects }); }} /></Field>
            <Field label="Tech"><input className={fieldClass} value={row.tech} placeholder="Python, React" onChange={(e) => { const projects = [...(profile.projects || [])]; projects[i] = { ...row, tech: e.target.value }; set({ projects }); }} /></Field>
            <Field label="Overview"><input className={fieldClass} value={row.overview || row.description || ""} onChange={(e) => { const projects = [...(profile.projects || [])]; projects[i] = { ...row, overview: e.target.value, description: e.target.value }; set({ projects }); }} /></Field>
            <Field label="Dates, optional"><input className={fieldClass} value={row.dates || ""} onChange={(e) => { const projects = [...(profile.projects || [])]; projects[i] = { ...row, dates: e.target.value }; set({ projects }); }} /></Field>
            <Field label="GitHub URL"><input className={fieldClass} value={row.github || ""} placeholder="https://github.com/..." onChange={(e) => { const projects = [...(profile.projects || [])]; projects[i] = { ...row, github: e.target.value }; set({ projects }); }} /></Field>
            <Field label="Live URL, optional"><input className={fieldClass} value={row.live || ""} placeholder="https://" onChange={(e) => { const projects = [...(profile.projects || [])]; projects[i] = { ...row, live: e.target.value }; set({ projects }); }} /></Field>
          </div>
        ))}
        <button type="button" className={btn.ghost} onClick={() => set({ projects: [...(profile.projects || []), { name: "", title: "", overview: "", description: "", tech: "", github: "", live: "", link: "", dates: "" }] })}>Add project</button>
      </Row>
      <Row id="profile-skills" title="Skills" hint="Press Enter to add one. Rise will not invent skills for you.">
        <div className="flex flex-wrap gap-1">
          {profile.skills.map((s) => (
            <span key={s} className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2 py-1 text-[12px]">
              <button type="button" className="inline-flex items-center gap-1" onClick={() => set({ skills: profile.skills.filter((x) => x !== s) })}>{s} <X className="size-3" /></button>
              <select aria-label={`${s} level`} className="bg-transparent text-[11px] text-subtle" value={(profile.skillLevels || {})[s] || "Working"} onChange={(e) => set({ skillLevels: { ...(profile.skillLevels || {}), [s]: e.target.value } })}>
                {["Learning", "Working", "Strong"].map((level) => <option key={level}>{level}</option>)}
              </select>
            </span>
          ))}
        </div>
        <Field label="Add a skill">
          <input className={fieldClass} value={skill} onChange={(e) => setSkill(e.target.value)} onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              const next = skill.split(",").map((s) => s.trim()).filter(Boolean);
              if (next.length) set({ skills: [...new Set([...profile.skills, ...next])] });
              setSkill("");
            }
          }} />
        </Field>
      </Row>
      <Row title="Certifications" hint="Name, issuer and year.">
        {(profile.certifications || []).map((row, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-3">
            {(["name", "issuer", "year"] as const).map((key) => (
              <Field key={key} label={key}><input className={fieldClass} value={row[key]} onChange={(e) => {
                const certifications = [...(profile.certifications || [])];
                certifications[i] = { ...row, [key]: e.target.value };
                set({ certifications });
              }} /></Field>
            ))}
          </div>
        ))}
        <button type="button" className={btn.ghost} onClick={() => set({ certifications: [...(profile.certifications || []), { name: "", issuer: "", year: "" }] })}>Add certification</button>
      </Row>
      <Row title="Languages" hint="Comma separated.">
        <Field label="Languages"><input className={fieldClass} value={(profile.languages || []).join(", ")} onChange={(e) => set({ languages: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} /></Field>
      </Row>
      <Row id="profile-links" title="Links" hint="LinkedIn is stored as a link. It is not scraped.">
        <Field label="GitHub URL"><input className={fieldClass} value={profile.github} onChange={(e) => set({ github: e.target.value })} /></Field>
        <Field label="LinkedIn URL"><input className={fieldClass} value={profile.linkedin} onChange={(e) => set({ linkedin: e.target.value })} /></Field>
        <Field label="Portfolio URL"><input className={fieldClass} value={profile.portfolio} onChange={(e) => set({ portfolio: e.target.value })} /></Field>
        <Field label="Target roles"><input className={fieldClass} value={profile.targets.join(", ")} onChange={(e) => set({ targets: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} /></Field>
        {profile.proof && (
          <div className="flex items-start gap-2.5 rounded-xl border border-line px-3 py-2.5">
            <AgentAvatar agent="proof" size="sm" />
            <p className="text-[14px] text-ink"><span className="font-semibold">Proof. </span>{profile.proof.note}</p>
          </div>
        )}
      </Row>
      <Row id="profile-availability" title="Availability" hint="Notice period and whether you can be found.">
        <Field label="Notice period"><input className={fieldClass} value={profile.availability} onChange={(e) => set({ availability: e.target.value })} /></Field>
        <Field label="Expected salary"><input className={fieldClass} value={profile.salary} onChange={(e) => set({ salary: e.target.value })} /></Field>
        <label className="flex items-center gap-2 text-[13px] text-ink">
          <input type="checkbox" checked={profile.openToWork} onChange={(e) => set({ openToWork: e.target.checked })} />
          Open to work
        </label>
      </Row>
      <Row id="profile-cv" title="CV" hint="A Word file keeps its styles. A PDF cannot be edited in place.">
        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-line px-3 py-3 text-[13px] transition hover:border-ink/30">
          <FileUp className="size-4 text-subtle" />
          <span>{cvName || profile.cvName || (profile.cvText ? "CV on file" : "Upload PDF or Word")}</span>
          <input type="file" accept=".pdf,.docx,application/pdf" className="sr-only" onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setCvName(file.name);
            try {
              const cvText = await readResumeFile(file, { minChars: 8 });
              const bytes = new Uint8Array(await file.arrayBuffer());
              let bin = "";
              for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
              const next = await uploadCv({ name: file.name, kind: file.name.toLowerCase().endsWith(".pdf") ? "pdf" : "docx", text: cvText, fileBase64: btoa(bin) });
              setProfile(next);
              setSaved(next);
            } catch (err) {
              setError(err instanceof Error ? err.message : "Could not read that file.");
            }
          }} />
        </label>
        {profile.cvNote && <p className="text-[12.5px] text-subtle">{profile.cvNote}</p>}
        {profile.cvText && <pre className="max-h-36 overflow-auto whitespace-pre-wrap rounded-lg border border-line bg-white p-3 font-sans text-[12.5px] text-ink-2">{profile.cvText}</pre>}
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn.secondary} onClick={async () => {
            const next = await polishCv();
            setProfile(next);
            setSaved(next);
          }}>Update CV with Rise</button>
          <button type="button" className={btn.ghost} onClick={async () => {
            const file = await downloadCv();
            if (!file.fileBase64) return;
            const bytes = Uint8Array.from(atob(file.fileBase64), (c) => c.charCodeAt(0));
            const blob = new Blob([bytes]);
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = file.name || "cv.docx";
            a.click();
            URL.revokeObjectURL(url);
          }}>Download</button>
          <button type="button" className={btn.ghost} onClick={async () => setProfile(await runProof())}>Check GitHub</button>
        </div>
        <Link href="/student/cv" className="text-[14px] font-medium text-ink underline-offset-2 hover:underline">Open CV & Match</Link>
      </Row>
      </div>
      {error && <p className="py-3 text-[13px] text-bad">{error}</p>}
      <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-end gap-2 border-t border-line bg-white px-4 py-3 md:-mx-8 md:px-8">
        <button type="button" className={btn.ghost} disabled={busy || !saved} onClick={() => saved && setProfile(saved)}>Cancel</button>
        <button type="button" className={btn.primary} disabled={busy} onClick={() => save()}>Save</button>
      </div>
    </div>
  );
}
