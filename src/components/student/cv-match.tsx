"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, BookOpen, Check, CircleAlert, CircleHelp, CircleX, Download, FileText, FileType2, Lock, Plus, RotateCcw, ShieldCheck, Sparkles, UploadCloud, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { btn } from "@/components/app/btn";
import { Card, PageHeader } from "@/components/app/page-header";
import { MatchRing } from "@/components/common/match-ring";
import { Tip } from "@/components/common/tip";
import { Pill } from "@/components/common/status";
import { AgentPill, BusyLabel } from "@/components/crew/agent-pill";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import { ResumePaper } from "@/components/student/resume-paper";
import { apiReachable, isLiveApi, matchResume, rewriteResume } from "@/lib/api";
import { ctaClass } from "@/components/student/ui";
import { downloadResume } from "@/lib/student/download";
import { hasProfileResume, profileToResumeText } from "@/lib/student/profile-resume";
import { getProfile, roles, saveProfile, signedIn } from "@/lib/student-portal/client";
import { analyze, type Analysis, type SkillResult } from "@/lib/student/analyze";
import { buildLearningPlan } from "@/lib/student/learn";
import { readResumeFile } from "@/lib/student/parse-file";
import { parseResume, resumeToText, type Resume } from "@/lib/student/resume";
import { buildAfter, countAdded, type Addition } from "@/lib/student/rewrite";
import { SAMPLES } from "@/lib/student/samples";
import { SKILL_BY_ID, type SkillDef } from "@/lib/student/skills";
import { cn } from "@/lib/utils";

function fallbackSkill(id: string, name: string): SkillDef {
  return { id, name, aliases: [name.toLowerCase()], category: "Tech", home: "experience" };
}

function analysisFromApi(results: { skillId: string; name: string; importance: "must" | "nice"; status: "matched" | "unclear" | "missing"; reason: string; evidence?: string | null }[], match: number): Analysis {
  const mapped: SkillResult[] = results.map((r) => ({
    skill: SKILL_BY_ID[r.skillId] ?? fallbackSkill(r.skillId, r.name),
    importance: r.importance,
    status: r.status,
    reason: r.reason,
    evidence: r.evidence ?? undefined,
  }));
  return {
    match,
    results: mapped,
    matched: mapped.filter((x) => x.status === "matched"),
    unclear: mapped.filter((x) => x.status === "unclear"),
    missing: mapped.filter((x) => x.status === "missing"),
  };
}

type Decision = { kind: "have"; proof: string } | { kind: "learn" };
type Step = 1 | 2 | 3;

const STEPS = [
  { n: 1, label: "Add resume and job" },
  { n: 2, label: "Check the match" },
  { n: 3, label: "Better resume" },
] as const;

const SAY = (m: number) =>
  m >= 80 ? "Strong match. Only small gaps are left." : m >= 60 ? "Good start. A few skills are missing or unclear." : m >= 40 ? "Some match. Add what is true and learn the rest." : "Big gap for this job. A learning plan will help.";

type Source = "profile" | "saved" | "own";

async function apiOn() {
  if (!isLiveApi()) return false;
  return (await apiReachable()) && isLiveApi();
}

export function CvMatch({ embedded = false }: { embedded?: boolean }) {
  const primary = embedded ? ctaClass : btn.primary;
  const [step, setStep] = useState<Step>(1);
  const [resumeText, setResumeText] = useState("");
  const [jd, setJd] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState<null | "check" | "rewrite">(null);
  const [before, setBefore] = useState<Resume | null>(null);
  const [first, setFirst] = useState<Analysis | null>(null);
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [after, setAfter] = useState<Resume | null>(null);
  const [second, setSecond] = useState<Analysis | null>(null);
  const [dl, setDl] = useState<null | "pdf" | "docx">(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [openRoles, setOpenRoles] = useState<{ title: string; company?: string; location: string; skills: string[] }[]>([]);
  const [pickedRole, setPickedRole] = useState<string | null>(null);
  const [sources, setSources] = useState<{ profile?: string; saved?: { text: string; name: string } }>({});
  const [source, setSource] = useState<Source>("own");
  const [loading, setLoading] = useState(embedded);
  useEffect(() => {
    if (!signedIn()) {
      void Promise.resolve().then(() => setLoading(false));
      return;
    }
    roles()
      .then((list) => setOpenRoles(list.map((r) => ({ title: r.title, company: r.company, location: r.location, skills: (r.skills || []).map((x) => x.name) }))))
      .catch(() => {});
    getProfile()
      .then((profile) => {
        const fromProfile = hasProfileResume(profile) ? profileToResumeText(profile) : undefined;
        const saved = profile.cvText.trim().length > 30 ? { text: profile.cvText, name: profile.cvName || "Saved CV" } : undefined;
        setSources({ profile: fromProfile, saved });
        if (fromProfile) {
          setResumeText(fromProfile);
          setFileName("Built from your RiseCrew profile");
          setSource("profile");
        } else if (saved) {
          setResumeText(saved.text);
          setFileName(saved.name);
          setSource("saved");
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const pickSource = (next: Source) => {
    setSource(next);
    setError(null);
    if (next === "profile" && sources.profile) {
      setResumeText(sources.profile);
      setFileName("Built from your RiseCrew profile");
    } else if (next === "saved" && sources.saved) {
      setResumeText(sources.saved.text);
      setFileName(sources.saved.name);
    }
  };

  const pickRole = (role: (typeof openRoles)[number]) => {
    setPickedRole(role.title + role.location);
    setError(null);
    const must = role.skills.length ? role.skills : [];
    setJd(
      [
        `${role.title}${role.company ? ` at ${role.company}` : ""}`,
        role.location,
        "",
        "Requirements:",
        ...(must.length ? must.map((x) => `- ${x}`) : ["- See the role page for the full list."]),
      ].join("\n"),
    );
  };

  const additions: Addition[] = useMemo(
    () => Object.entries(decisions).filter(([, d]) => d.kind === "have").map(([skillId, d]) => ({ skillId, proof: d.kind === "have" ? d.proof : "" })),
    [decisions],
  );
  const learnIds = useMemo(() => Object.entries(decisions).filter(([, d]) => d.kind === "learn").map(([id]) => id), [decisions]);

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setError(null);
    setReading(true);
    try {
      const text = await readResumeFile(f);
      setResumeText(text);
      setFileName(f.name);
      setSource("own");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not read this file. Please paste the text instead.");
    } finally {
      setReading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const trySample = (id?: string) => {
    const sample = SAMPLES.find((s) => s.id === id) ?? SAMPLES[0];
    setResumeText(sample.resume);
    setJd(sample.job);
    setFileName(null);
    setSource("own");
    setPickedRole(null);
    setError(null);
  };

  const check = async () => {
    setError(null);
    const r = parseResume(resumeText);
    setBusy("check");
    try {
      let a: Analysis;
      const remote = (await apiOn()) ? await matchResume(resumeText, jd).catch(() => null) : null;
      if (remote) {
        a = analysisFromApi(remote.results, remote.match);
      } else {
        a = analyze(r, jd);
      }
      if (!a.results.length) {
        setError("Rise could not find any known skills in this job post. Paste the full job post with its requirements.");
        setBusy(null);
        return;
      }
      setBefore(r);
      setFirst(a);
      setDecisions({});
      setAfter(null);
      setSecond(null);
      setStep(2);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not check this match. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  const rewrite = async () => {
    if (!before) return;
    setBusy("rewrite");
    try {
      const a = buildAfter(before, additions);
      setAfter(a);
      const remote = (await apiOn()) ? await rewriteResume(resumeText, jd, additions).catch(() => null) : null;
      if (remote) {
        // Prefer a structured re-match of the After resume so the skill lists stay filled in
        const rematch = await matchResume(resumeToText(a), jd).catch(() => null);
        if (rematch && rematch.results.length) setSecond(analysisFromApi(rematch.results, rematch.match));
        else setSecond({ ...analyze(a, jd), match: remote.match });
      } else {
        setSecond(analyze(a, jd));
      }
      if (signedIn()) {
        const names = additions.map((item) => SKILL_BY_ID[item.skillId]?.name).filter(Boolean) as string[];
        const current = await getProfile().catch(() => null);
        if (current) {
          await saveProfile({
            ...current,
            skills: [...new Set([...current.skills, ...names])],
            cvText: resumeToText(a),
          }).catch(() => {});
        }
      }
      setStep(3);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not rewrite the resume. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  const reset = () => {
    setStep(1);
    setBefore(null);
    setFirst(null);
    setAfter(null);
    setSecond(null);
    setDecisions({});
  };

  const download = async (kind: "pdf" | "docx", from?: Resume) => {
    const r = from ?? after;
    if (!r) return;
    setDl(kind);
    try {
      await downloadResume(r, kind);
      toast.success(kind === "pdf" ? "PDF downloaded" : "Word file downloaded");
    } catch {
      toast.error("Could not make the file. Please try again.");
    } finally {
      setDl(null);
    }
  };

  const canCheck = resumeText.trim().length > 30 && jd.trim().length > 20;

  return (
    <div className={embedded ? "" : "mx-auto max-w-[1240px] px-4 py-8 sm:px-8"}>
      <PageHeader
        title="CV & Match"
        sub="Match your resume to a job, add only the skills you really have, and download a better resume."
        actions={
          <AgentPill agent="rise" pulse={false}>
            Rise · Career Coach
          </AgentPill>
        }
      />

      <Stepper step={step} onBack={(n) => (n < step ? setStep(n) : undefined)} canJump={!!first} />

      <AnimatePresence mode="wait">
        {step === 1 && (
          <motion.div key="s1" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="mt-6">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <Card className="flex flex-col p-5 sm:p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-semibold text-ink">1. Your resume</h2>
                  <span className="text-[12px] text-subtle">PDF, Word or paste</span>
                </div>
                {(sources.profile || sources.saved) && (
                  <div className="mt-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Resume source">
                    {sources.profile && (
                      <button type="button" role="tab" aria-selected={source === "profile"} onClick={() => pickSource("profile")} className={chip(source === "profile")}>
                        From my profile
                      </button>
                    )}
                    {sources.saved && (
                      <button type="button" role="tab" aria-selected={source === "saved"} onClick={() => pickSource("saved")} className={chip(source === "saved")}>
                        My saved CV
                      </button>
                    )}
                    <button type="button" role="tab" aria-selected={source === "own"} onClick={() => fileRef.current?.click()} className={chip(source === "own")}>
                      Upload another
                    </button>
                  </div>
                )}
                <input ref={fileRef} type="file" accept=".pdf,.docx,.txt" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDrag(true);
                  }}
                  onDragLeave={() => setDrag(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDrag(false);
                    onFile(e.dataTransfer.files?.[0]);
                  }}
                  className={cn("mt-4 flex items-center gap-3 rounded-2xl border border-dashed p-4 transition", drag ? "border-rise bg-rise-soft" : "border-ink/15 bg-cream/60")}
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-ink-2 shadow-soft">{fileName ? <FileText className="size-4.5" /> : <UploadCloud className="size-4.5" />}</span>
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="truncate text-[13.5px] font-medium text-ink">{reading ? "Reading your file" : fileName ?? "Drop a PDF or Word file here"}</p>
                    <p className="mt-0.5 text-[12px] text-subtle">{reading ? "This happens on your device" : source === "profile" ? "Edit below for this match. Your profile is not changed." : fileName ? "Text was read. You can edit it below." : "Or paste your resume text below"}</p>
                  </div>
                  <button className={cn(btn.secondary, btn.sm)} onClick={() => fileRef.current?.click()} disabled={reading}>
                    {source === "profile" ? "Upload file" : fileName ? "Change" : "Choose file"}
                  </button>
                </div>
                {loading ? (
                  <div className="mt-3 min-h-64 flex-1 animate-pulse rounded-2xl border border-line bg-cream/60" aria-label="Loading your resume" />
                ) : (
                <textarea
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  placeholder={"Paste your resume text here.\n\nTip: use headings like Skills, Experience, Projects, Education."}
                  className="mt-3 min-h-64 w-full flex-1 resize-none rounded-2xl border border-line bg-white p-3.5 text-[13px] leading-relaxed text-ink outline-none transition placeholder:text-subtle/70 focus:border-rise/60 focus:ring-4 focus:ring-rise/15"
                  aria-label="Resume text"
                />
                )}
                {resumeText.trim().length > 30 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[12.5px] text-subtle">
                    <span className="mr-auto">Get this resume as a clean, ATS friendly file</span>
                    <button type="button" className={cn(btn.secondary, btn.sm)} disabled={!!dl} onClick={() => download("pdf", parseResume(resumeText))}>
                      <Download className="size-3.5" /> {dl === "pdf" ? "Making PDF" : "PDF"}
                    </button>
                    <button type="button" className={cn(btn.secondary, btn.sm)} disabled={!!dl} onClick={() => download("docx", parseResume(resumeText))}>
                      <FileType2 className="size-3.5" /> {dl === "docx" ? "Making Word" : "Word"}
                    </button>
                  </div>
                )}
              </Card>

              <Card className="flex flex-col p-5 sm:p-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-[15px] font-semibold text-ink">2. The job post</h2>
                  <span className="text-[12px] text-subtle">Paste the full post</span>
                </div>
                {openRoles.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {openRoles.slice(0, 4).map((role) => (
                      <button key={role.title + role.location} type="button" className={chip(pickedRole === role.title + role.location)} onClick={() => pickRole(role)}>
                        {role.title}
                      </button>
                    ))}
                  </div>
                )}
                <textarea
                  value={jd}
                  onChange={(e) => setJd(e.target.value)}
                  placeholder={"Paste the job post here.\n\nInclude the requirements and the good to have list."}
                  className="mt-4 min-h-[22rem] w-full flex-1 resize-none rounded-2xl border border-line bg-white p-3.5 text-[13px] leading-relaxed text-ink outline-none transition placeholder:text-subtle/70 focus:border-rise/60 focus:ring-4 focus:ring-rise/15"
                  aria-label="Job post text"
                />
              </Card>
            </div>

            {error && (
              <p role="alert" className="mt-4 flex items-start gap-2 rounded-2xl border border-bad/20 bg-bad/5 px-4 py-3 text-[13px] text-bad">
                <CircleAlert className="mt-0.5 size-4 shrink-0" /> {error}
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button className={cn(primary, "h-11 px-6")} disabled={!canCheck || !!busy} onClick={check}>
                {busy === "check" ? <BusyLabel>Rise is reading</BusyLabel> : (<>Check my match <ArrowRight className="size-4" /></>)}
              </button>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex h-11 items-center gap-1.5 rounded-full border border-line bg-white px-3 text-[12.5px] font-medium text-ink-2">
                  <Sparkles className="size-4 text-rise" /> Try a sample
                </span>
                {SAMPLES.map((s) => (
                  <button key={s.id} type="button" className={cn(btn.secondary, "h-11")} onClick={() => trySample(s.id)}>
                    {s.label}
                  </button>
                ))}
              </div>
              <span className="flex items-center gap-1.5 text-[12.5px] text-subtle sm:ml-auto">
                <Lock className="size-3.5" /> {embedded ? "Only you see this. Rise reads it just to check the match." : "Your resume stays in this browser. Nothing is uploaded."}
              </span>
            </div>
          </motion.div>
        )}

        {step === 2 && first && (
          <motion.div key="s2" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="mt-6">
            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[320px_1fr]">
              <div className="space-y-5 lg:sticky lg:top-24">
                <Card className="p-6 text-center">
                  <MatchRing value={first.match} size={170} stroke={14} color="#22b07d" label="your match" />
                  <p className="mt-4 text-[14px] font-semibold text-ink">{SAY(first.match)}</p>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-left">
                    <Count tone="green" n={first.matched.length} label="Matched" />
                    <Count tone="amber" n={first.unclear.length} label="Unclear" />
                    <Count tone="red" n={first.missing.length} label="Missing" />
                  </div>
                </Card>
                <div className="flex items-start gap-3 rounded-2xl border border-rise/25 bg-rise-soft/70 p-4">
                  <AgentAvatar agent="rise" size="sm" />
                  <p className="text-[12.5px] leading-relaxed text-ink-2">
                    <b className="font-semibold text-ink">Rise only adds what you confirm.</b> Pick &quot;I have this&quot; only if it is true. Anything else can go to your learning plan.
                  </p>
                </div>
              </div>

              <div className="space-y-5">
                {first.matched.length > 0 && (
                  <Card className="p-5">
                    <GroupTitle icon={<Check className="size-3.5" strokeWidth={3} />} tone="green" title="Matched" sub="Clearly shown on your resume" />
                    <div className="mt-3 flex flex-wrap gap-2">
                      {first.matched.map((r) => (
                        <span key={r.skill.id} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-ok/10 px-3 text-[13px] font-medium text-[#0d7a4d] ring-1 ring-inset ring-ok/20" title={r.reason}>
                          <Check className="size-3.5" strokeWidth={3} /> {r.skill.name}
                        </span>
                      ))}
                    </div>
                  </Card>
                )}

                <SkillGroup tone="amber" title="Unclear" sub="Mentioned weakly. Make it clear if it is true." items={first.unclear} decisions={decisions} setDecisions={setDecisions} />
                <SkillGroup tone="red" title="Missing" sub="Not found on your resume" items={first.missing} decisions={decisions} setDecisions={setDecisions} />

                <div className="sticky bottom-4 z-10 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white/95 p-3 pl-5 shadow-float backdrop-blur">
                  <p className="text-[13px] text-ink-2">
                    {additions.length + learnIds.length === 0 ? (
                      "Choose at least one skill above"
                    ) : (
                      <>
                        <b className="font-semibold text-ink">{additions.length}</b> to add · <b className="font-semibold text-ink">{learnIds.length}</b> to learn
                      </>
                    )}
                  </p>
                  <div className="ml-auto flex gap-2">
                    <button className={btn.ghost} onClick={() => setStep(1)}>
                      <ArrowLeft className="size-4" /> Back
                    </button>
                    <button className={cn(primary, "h-10 px-5")} disabled={!!busy || (!additions.length && !learnIds.length)} onClick={rewrite}>
                      {busy === "rewrite" ? <BusyLabel>Rise is writing</BusyLabel> : (<>Rewrite my resume <ArrowRight className="size-4" /></>)}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {step === 3 && first && second && before && after && (
          <motion.div key="s3" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="mt-6 space-y-5">
            <Card className="overflow-hidden">
              <div className="grid grid-cols-1 gap-6 p-6 sm:p-7 md:grid-cols-[auto_1fr] md:items-center">
                <div className="flex items-center gap-4 sm:gap-6">
                  <div className="text-center">
                    <MatchRing value={first.match} size={96} stroke={9} label="before" color="#b9b2a5" duration={0.6} />
                  </div>
                  <ArrowRight className="size-5 text-subtle" />
                  <div className="text-center">
                    <MatchRing value={second.match} from={first.match} size={150} stroke={13} label="new match" color="#22b07d" duration={1.6} />
                  </div>
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Pill tone="green" dot>
                      {second.match >= first.match ? `+${second.match - first.match} points` : "No change"}
                    </Pill>
                    <Pill tone="gray">
                      {countAdded(after)} {countAdded(after) === 1 ? "addition" : "additions"} you confirmed
                    </Pill>
                  </div>
                  <h2 className="mt-3 text-[22px] font-semibold leading-tight tracking-[-0.03em] text-ink">Your better resume is ready</h2>
                  <p className="mt-1.5 max-w-xl text-[13.5px] leading-relaxed text-subtle">Rise placed each line in the right section. Added lines are highlighted in green. Check every line before you send it.</p>
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <button className={cn(primary, "h-11 px-5")} onClick={() => download("pdf")} disabled={!!dl}>
                      <Download className="size-4" /> {dl === "pdf" ? "Making PDF" : "Download PDF"}
                    </button>
                    <button className={cn(btn.secondary, "h-11 px-5")} onClick={() => download("docx")} disabled={!!dl}>
                      <FileType2 className="size-4" /> {dl === "docx" ? "Making Word file" : "Download Word"}
                    </button>
                    <button className={cn(btn.ghost, "h-11")} onClick={() => setStep(2)}>
                      <ArrowLeft className="size-4" /> Change choices
                    </button>
                  </div>
                </div>
              </div>
            </Card>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <div>
                <div className="mb-2.5 flex items-center gap-2 px-1">
                  <span className="rounded-full bg-ink/6 px-2.5 py-1 text-[11.5px] font-semibold text-ink-2">Before</span>
                  <span className="text-[12px] text-subtle">Your original</span>
                </div>
                <ResumePaper resume={before} />
              </div>
              <div>
                <div className="mb-2.5 flex items-center gap-2 px-1">
                  <span className="rounded-full bg-rise-soft px-2.5 py-1 text-[11.5px] font-semibold text-[#0e7a53] ring-1 ring-rise/25">After</span>
                  <span className="text-[12px] text-subtle">Added lines are green</span>
                </div>
                <ResumePaper resume={after} highlight className="ring-1 ring-rise/20" />
              </div>
            </div>

            {learnIds.length > 0 && (
              <Card className="p-6">
                <div className="flex items-center gap-2.5">
                  <span className="grid size-8 place-items-center rounded-xl bg-rise-soft text-[#13865c]">
                    <BookOpen className="size-4" />
                  </span>
                  <div>
                    <h3 className="text-[15px] font-semibold text-ink">Your learning plan</h3>
                    <p className="text-[12.5px] text-subtle">Skills you want to learn. Add them to your resume once you can show them.</p>
                  </div>
                </div>
                <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {buildLearningPlan(learnIds).map((w) => (
                    <div key={w.title} className="rounded-2xl border border-line bg-cream/50 p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#13865c]">{w.week}</p>
                      <p className="mt-1 text-[14px] font-semibold text-ink">{w.title}</p>
                      <ul className="mt-2.5 space-y-1.5">
                        {w.items.map((it) => (
                          <li key={it} className="flex gap-2 text-[12.5px] leading-snug text-ink-2">
                            <span className="mt-1.5 size-1 shrink-0 rounded-full bg-ink/40" /> {it}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-5 py-3.5 text-[12.5px] text-subtle shadow-soft">
              <span className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-rise" /> Rise added only what you confirmed. AI can make mistakes, so read every line.
              </span>
              <button className={cn(btn.ghost, btn.sm)} onClick={reset}>
                <RotateCcw className="size-3.5" /> Start over
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Stepper({ step, onBack, canJump }: { step: Step; onBack: (n: Step) => void; canJump: boolean }) {
  return (
    <ol className="mt-6 flex items-center gap-2 overflow-x-auto scrollbar-none" aria-label="Steps">
      {STEPS.map((s, i) => {
        const done = s.n < step;
        const active = s.n === step;
        return (
          <li key={s.n} className="flex items-center gap-2">
            <button
              onClick={() => canJump && onBack(s.n as Step)}
              disabled={!done || !canJump}
              className={cn(
                "flex h-9 items-center gap-2 whitespace-nowrap rounded-full border pl-1.5 pr-3.5 text-[13px] font-medium transition",
                active ? "border-rise bg-rise text-white" : done ? "border-line bg-white text-ink hover:border-ink/25" : "border-line bg-white/60 text-subtle",
              )}
            >
              <span className={cn("grid size-6 place-items-center rounded-full text-[11.5px] font-semibold", active ? "bg-white/15" : done ? "bg-rise text-white" : "bg-ink/6")}>{done ? <Check className="size-3.5" strokeWidth={3} /> : s.n}</span>
              {s.label}
            </button>
            {i < STEPS.length - 1 && <span className="h-px w-5 bg-ink/15 sm:w-8" />}
          </li>
        );
      })}
    </ol>
  );
}

const chip = (on: boolean) =>
  cn(
    "inline-flex h-8 items-center rounded-full border px-3 text-[12.5px] font-medium transition",
    on ? "border-rise bg-rise-soft text-[#13865c]" : "border-line bg-white text-ink-2 hover:border-rise/50 hover:text-[#13865c]",
  );

const TONE = {
  green: { chip: "bg-ok/10 text-[#0d7a4d]", num: "text-[#0d7a4d]" },
  amber: { chip: "bg-warn/12 text-[#9a6200]", num: "text-[#9a6200]" },
  red: { chip: "bg-bad/10 text-bad", num: "text-bad" },
} as const;

function Count({ tone, n, label }: { tone: keyof typeof TONE; n: number; label: string }) {
  return (
    <div className={cn("rounded-xl px-3 py-2", TONE[tone].chip)}>
      <p className="text-[20px] font-semibold leading-none tabular-nums">{n}</p>
      <p className="mt-1 text-[11px] font-medium">{label}</p>
    </div>
  );
}

function GroupTitle({ icon, tone, title, sub }: { icon: React.ReactNode; tone: keyof typeof TONE; title: string; sub: string }) {
  return (
    <div className="flex items-center gap-2.5">
      <span className={cn("grid size-6 place-items-center rounded-full", TONE[tone].chip)}>{icon}</span>
      <h3 className="text-[15px] font-semibold text-ink">{title}</h3>
      <span className="text-[12.5px] text-subtle">{sub}</span>
    </div>
  );
}

function SkillGroup({
  tone,
  title,
  sub,
  items,
  decisions,
  setDecisions,
}: {
  tone: "amber" | "red";
  title: string;
  sub: string;
  items: SkillResult[];
  decisions: Record<string, Decision>;
  setDecisions: React.Dispatch<React.SetStateAction<Record<string, Decision>>>;
}) {
  if (!items.length) return null;
  return (
    <Card className="p-5">
      <GroupTitle icon={tone === "amber" ? <CircleHelp className="size-3.5" strokeWidth={2.6} /> : <CircleX className="size-3.5" strokeWidth={2.6} />} tone={tone} title={`${title} (${items.length})`} sub={sub} />
      <ul className="mt-3 space-y-2.5">
        {items.map((r) => {
          const d = decisions[r.skill.id];
          const set = (next: Decision | undefined) =>
            setDecisions((prev) => {
              const copy = { ...prev };
              if (next) copy[r.skill.id] = next;
              else delete copy[r.skill.id];
              return copy;
            });
          return (
            <li key={r.skill.id} className={cn("rounded-2xl border p-4 transition", d?.kind === "have" ? "border-ok/40 bg-ok/5" : d?.kind === "learn" ? "border-sky-300/60 bg-sky-50" : tone === "amber" ? "border-warn/25 bg-warn/5" : "border-bad/20 bg-bad/[0.03]")}>
              <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-[14.5px] font-semibold text-ink">
                    {r.skill.name}
                    <span className={cn("rounded-full px-2 py-0.5 text-[10.5px] font-semibold", r.importance === "must" ? "bg-ink text-white" : "bg-ink/6 text-ink-2")}>{r.importance === "must" ? "Must have" : "Good to have"}</span>
                  </p>
                  <p className="mt-0.5 text-[12.5px] leading-snug text-subtle">{r.reason}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => set(d?.kind === "have" ? undefined : { kind: "have", proof: "" })}
                    aria-pressed={d?.kind === "have"}
                    className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[12.5px] font-medium transition", d?.kind === "have" ? "border-ok bg-ok text-white" : "border-line bg-white text-ink hover:border-ok/50 hover:text-[#0d7a4d]")}
                  >
                    {d?.kind === "have" ? <Check className="size-3.5" strokeWidth={3} /> : <Plus className="size-3.5" />} I have this, add it
                  </button>
                  <button
                    onClick={() => set(d?.kind === "learn" ? undefined : { kind: "learn" })}
                    aria-pressed={d?.kind === "learn"}
                    className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[12.5px] font-medium transition", d?.kind === "learn" ? "border-sky-600 bg-sky-600 text-white" : "border-line bg-white text-ink hover:border-sky-400 hover:text-sky-700")}
                  >
                    {d?.kind === "learn" ? <Check className="size-3.5" strokeWidth={3} /> : <BookOpen className="size-3.5" />} I want to learn this
                  </button>
                </div>
              </div>
              {d?.kind === "have" && (
                <div className="mt-3">
                  <label className="flex items-center justify-between text-[12px] font-medium text-ink-2">
                    Where did you use it? <span className="font-normal text-subtle">Optional, one short line</span>
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      value={d.proof}
                      maxLength={140}
                      onChange={(e) => set({ kind: "have", proof: e.target.value })}
                      placeholder="Example: filed GSTR-3B for 3 months in my internship"
                      className="h-10 w-full rounded-xl border border-line bg-white px-3 pr-9 text-[13px] text-ink outline-none placeholder:text-subtle/70 focus:border-rise/60 focus:ring-4 focus:ring-rise/15"
                    />
                    {d.proof && (
                      <span className="absolute right-2 top-1/2 -translate-y-1/2">
                        <Tip label="Clear line">
                          <button onClick={() => set({ kind: "have", proof: "" })} aria-label="Clear" className="grid size-6 place-items-center rounded-md text-subtle hover:bg-cream hover:text-ink">
                            <X className="size-3.5" />
                          </button>
                        </Tip>
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-[11.5px] text-subtle">Rise adds {r.skill.name} to your Skills. With a line, it also writes one clean bullet. Nothing else is invented.</p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
