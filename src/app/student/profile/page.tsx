"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { FileUp, X } from "lucide-react";
import { btn } from "@/components/app/btn";
import { Card } from "@/components/app/page-header";
import { Pill } from "@/components/common/status";
import { AgentNote, Field, fieldClass } from "@/components/student/ui";
import { downloadCv, getProfile, polishCv, runProof, saveProfile, signedIn, uploadCv, type Profile } from "@/lib/student-portal/client";
import { readResumeFile } from "@/lib/student/parse-file";

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [skill, setSkill] = useState("");
  const [cvName, setCvName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!signedIn()) {
      router.replace("/student/login");
      return;
    }
    getProfile().then(setProfile).catch((err) => setError(err.message));
  }, [router]);

  if (!profile) return <p className="text-[13px] text-subtle">{error || "Loading profile…"}</p>;

  const set = (patch: Partial<Profile>) => setProfile({ ...profile, ...patch });
  const initials = profile.name.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || "").join("") || "ST";

  const save = async (extra?: Partial<Profile>) => {
    setBusy(true);
    setError("");
    try {
      setProfile(await saveProfile({ ...profile, ...extra }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save.");
    } finally {
      setBusy(false);
    }
  };

  const addSkills = (raw: string) => {
    const next = raw.split(",").map((s) => s.trim()).filter(Boolean);
    if (!next.length) return;
    set({ skills: [...new Set([...profile.skills, ...next])] });
    setSkill("");
  };

  return (
    <div data-testid="student-profile" className="grid items-start gap-4 lg:grid-cols-[240px_1fr]">
      <Card className="p-4 lg:sticky lg:top-4">
        <span className="grid size-12 place-items-center rounded-full bg-ink text-[14px] font-semibold text-white">{initials}</span>
        <p className="mt-3 text-[16px] font-semibold text-ink">{profile.name || "Your name"}</p>
        <p className="text-[13px] text-ink-2">{profile.headline || profile.targets[0] || "Add a headline"}</p>
        <p className="text-[13px] text-subtle">{profile.education?.school || "Add your college"}</p>
        <p className="text-[13px] text-subtle">{profile.city || "Add a city"}</p>
        <div className="mt-3">{profile.openToWork ? <Pill tone="green">Open to work</Pill> : <Pill>Not open</Pill>}</div>
        <ul className="mt-3 space-y-1 text-[12.5px]">
          {profile.github && <li><a className="underline" href={profile.github}>GitHub</a></li>}
          {profile.linkedin && <li><a className="underline" href={profile.linkedin}>LinkedIn</a></li>}
          {profile.portfolio && <li><a className="underline" href={profile.portfolio}>Portfolio</a></li>}
        </ul>
        <div className="mt-4 space-y-2">
          <AgentNote agent="proof" title="Proof agent verified" text={profile.proof?.note || "Check GitHub to verify public work."} />
          <div className="rounded-2xl border border-line p-2">
            <AgentNote agent="rise" title="Rise" text={(profile.tips && profile.tips[0]) || profile.strength.next} />
            <ul className="mt-1 space-y-1 pl-9 text-[12px] text-ink-2">
              {(profile.tips || []).slice(1).map((tip) => <li key={tip}>{tip}</li>)}
            </ul>
          </div>
        </div>
      </Card>
      <div className="space-y-3">
        <Card className="space-y-3 p-4">
          <h2 className="text-[14px] font-semibold">Basics</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Name"><input className={fieldClass} value={profile.name} onChange={(e) => set({ name: e.target.value })} /></Field>
            <Field label="City"><input className={fieldClass} value={profile.city} onChange={(e) => set({ city: e.target.value })} /></Field>
            <Field label="Headline"><input className={fieldClass} value={profile.headline || ""} onChange={(e) => set({ headline: e.target.value })} /></Field>
          <Field label="About"><input className={fieldClass} value={profile.about || ""} onChange={(e) => set({ about: e.target.value })} /></Field>
          <Field label="Target roles"><input className={fieldClass} value={profile.targets.join(", ")} onChange={(e) => set({ targets: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} /></Field>
          <Field label="WhatsApp"><input className={fieldClass} value={profile.phone || ""} placeholder="+91" onChange={(e) => set({ phone: e.target.value })} /></Field>
          </div>
          <label className="flex items-center gap-2 text-[13px] font-medium text-ink">
            <input type="checkbox" checked={profile.openToWork} onChange={(e) => set({ openToWork: e.target.checked })} />
            Open to work
          </label>
        </Card>
        <Card className="space-y-3 p-4">
          <h2 className="text-[14px] font-semibold">Education</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="College"><input className={fieldClass} value={profile.education?.school || ""} onChange={(e) => set({ education: { school: e.target.value, degree: profile.education?.degree || "", branch: profile.education?.branch || "", year: profile.education?.year || "", cgpa: profile.education?.cgpa || "" } })} /></Field>
            <Field label="Degree"><input className={fieldClass} value={profile.education?.degree || ""} onChange={(e) => set({ education: { ...(profile.education || { school: "", branch: "", year: "", cgpa: "" }), degree: e.target.value } })} /></Field>
            <Field label="Branch"><input className={fieldClass} value={profile.education?.branch || ""} onChange={(e) => set({ education: { ...(profile.education || { school: "", degree: "", year: "", cgpa: "" }), branch: e.target.value } })} /></Field>
            <Field label="Graduation year"><input className={fieldClass} value={profile.education?.year || ""} onChange={(e) => set({ education: { ...(profile.education || { school: "", degree: "", branch: "", cgpa: "" }), year: e.target.value } })} /></Field>
            <Field label="CGPA (optional)"><input className={fieldClass} value={profile.education?.cgpa || ""} onChange={(e) => set({ education: { ...(profile.education || { school: "", degree: "", branch: "", year: "" }), cgpa: e.target.value } })} /></Field>
          </div>
        </Card>
        <Card className="space-y-3 p-4">
          <h2 className="text-[14px] font-semibold">Experience</h2>
          {(profile.experience || []).map((row, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-2">
              {(["company", "role", "dates", "description"] as const).map((key) => (
                <Field key={key} label={key}>
                  <input className={fieldClass} value={row[key]} onChange={(e) => {
                    const experience = [...(profile.experience || [])];
                    experience[i] = { ...row, [key]: e.target.value };
                    set({ experience });
                  }} />
                </Field>
              ))}
            </div>
          ))}
          <button type="button" className={btn.ghost} onClick={() => set({ experience: [...(profile.experience || []), { company: "", role: "", dates: "", description: "" }] })}>Add internship</button>
        </Card>
        <Card className="space-y-3 p-4">
          <h2 className="text-[14px] font-semibold">Projects</h2>
          {(profile.projects || []).map((row, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-2">
              {(["title", "link", "tech", "description"] as const).map((key) => (
                <Field key={key} label={key}>
                  <input className={fieldClass} value={row[key]} onChange={(e) => {
                    const projects = [...(profile.projects || [])];
                    projects[i] = { ...row, [key]: e.target.value };
                    set({ projects });
                  }} />
                </Field>
              ))}
            </div>
          ))}
          <button type="button" className={btn.ghost} onClick={() => set({ projects: [...(profile.projects || []), { title: "", link: "", tech: "", description: "" }] })}>Add project</button>
        </Card>
        <Card className="space-y-3 p-4">
          <h2 className="text-[14px] font-semibold">Certifications and languages</h2>
          <Field label="Languages"><input className={fieldClass} value={(profile.languages || []).join(", ")} onChange={(e) => set({ languages: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })} /></Field>
          {(profile.certifications || []).map((row, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-3">
              {(["name", "issuer", "year"] as const).map((key) => (
                <Field key={key} label={key}>
                  <input className={fieldClass} value={row[key]} onChange={(e) => {
                    const certifications = [...(profile.certifications || [])];
                    certifications[i] = { ...row, [key]: e.target.value };
                    set({ certifications });
                  }} />
                </Field>
              ))}
            </div>
          ))}
          <button type="button" className={btn.ghost} onClick={() => set({ certifications: [...(profile.certifications || []), { name: "", issuer: "", year: "" }] })}>Add certification</button>
        </Card>
        <Card className="space-y-3 p-4">
          <h2 className="text-[14px] font-semibold">Skills</h2>
          <div className="flex flex-wrap gap-1">
            {profile.skills.map((s) => (
              <button key={s} type="button" className="inline-flex items-center gap-1 rounded-full bg-ink/5 px-2 py-1 text-[12px]" onClick={() => set({ skills: profile.skills.filter((x) => x !== s) })}>
                {s} <X className="size-3" />
              </button>
            ))}
          </div>
          <Field label="Add a skill">
            <input
              className={fieldClass}
              value={skill}
              placeholder="Type a skill and press Enter"
              onChange={(e) => setSkill(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addSkills(skill);
                }
              }}
            />
          </Field>
        </Card>
        <Card className="space-y-3 p-4">
          <h2 className="text-[14px] font-semibold">Links</h2>
          <Field label="GitHub URL"><input className={fieldClass} value={profile.github} onChange={(e) => set({ github: e.target.value })} /></Field>
          <Field label="LinkedIn URL (link only)"><input className={fieldClass} value={profile.linkedin} onChange={(e) => set({ linkedin: e.target.value })} /></Field>
          <Field label="Portfolio URL"><input className={fieldClass} value={profile.portfolio} onChange={(e) => set({ portfolio: e.target.value })} /></Field>
        </Card>
        <Card className="space-y-3 p-4">
          <h2 className="text-[14px] font-semibold">Availability</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Notice period"><input className={fieldClass} value={profile.availability} onChange={(e) => set({ availability: e.target.value })} /></Field>
            <Field label="Expected salary"><input className={fieldClass} value={profile.salary} onChange={(e) => set({ salary: e.target.value })} /></Field>
          </div>
        </Card>
        <Card className="space-y-3 p-4">
          <h2 className="text-[14px] font-semibold">CV</h2>
          <label className="flex cursor-pointer flex-col items-center gap-1 rounded-2xl border border-dashed border-line bg-cream/50 px-4 py-5 text-center transition hover:border-ink/20">
            <FileUp className="size-4 text-subtle" />
            <span className="text-[13px] font-medium text-ink">{cvName || (profile.cvText ? "CV on file" : "Drop a PDF or Word file")}</span>
            <span className="text-[12px] text-subtle">We read the text to suggest skills. Nothing is invented.</span>
            <input
              type="file"
              accept=".pdf,.docx,application/pdf"
              className="sr-only"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setCvName(file.name);
                try {
                  const cvText = await readResumeFile(file, { minChars: 8 });
                  const data = await file.arrayBuffer();
                  const bytes = new Uint8Array(data);
                  let bin = "";
                  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
                  const fileBase64 = btoa(bin);
                  const kind = file.name.toLowerCase().endsWith(".pdf") ? "pdf" : "docx";
                  setProfile(await uploadCv({ name: file.name, kind, text: cvText, fileBase64 }));
                } catch (err) {
                  setError(err instanceof Error ? err.message : "Could not read that file.");
                }
              }}
            />
          </label>
          {profile.cvNote && <p className="text-[12.5px] text-subtle">{profile.cvNote}</p>}
          {profile.cvText && (
            <pre className="max-h-40 overflow-auto whitespace-pre-wrap rounded-2xl bg-cream/70 p-3 font-sans text-[12.5px] text-ink-2">{profile.cvText}</pre>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btn.secondary} onClick={async () => setProfile(await polishCv())}>Update CV with Rise</button>
            <button
              type="button"
              className={btn.ghost}
              onClick={async () => {
                const file = await downloadCv();
                if (!file.fileBase64) return;
                const bytes = Uint8Array.from(atob(file.fileBase64), (c) => c.charCodeAt(0));
                const blob = new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = file.name || "cv.docx";
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              Download
            </button>
          </div>
        </Card>
        {profile.proof && (
          <Card className="space-y-2 p-4">
            <h2 className="text-[14px] font-semibold">Verified skills</h2>
            <p className="text-[13px] text-subtle">{profile.proof.note}</p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {profile.proof.skills.map((s) => (
                <li key={s.name} className="rounded-2xl border border-line px-3 py-2">
                  <p className="text-[13px] font-semibold">{s.name}</p>
                  <p className="text-[12px] text-subtle">{s.evidence}</p>
                </li>
              ))}
            </ul>
          </Card>
        )}
        {error && <p className="text-[13px] text-bad">{error}</p>}
        <div className="sticky bottom-3 flex gap-2 rounded-2xl border border-line bg-white/95 p-2 shadow-float backdrop-blur">
          <button type="button" className={btn.primary} disabled={busy} onClick={() => save()}>Save</button>
          <button
            type="button"
            className={btn.secondary}
            disabled={busy}
            onClick={async () => {
              await save();
              setProfile(await runProof());
            }}
          >
            Check GitHub
          </button>
          <span className="ml-auto self-center pr-2 text-[12px] text-subtle">Strength {profile.strength.score}%</span>
        </div>
      </div>
    </div>
  );
}
