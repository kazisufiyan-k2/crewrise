"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, BookOpen, Check, CircleAlert, CircleHelp, CircleX, Download, FileText, FileType2, Lock, Plus, RotateCcw, ShieldCheck, Sparkles, UploadCloud, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { btn } from "@/components/app/btn";
import { PageHeader } from "@/components/app/page-header";
import { MatchRing } from "@/components/common/match-ring";
import { Tip } from "@/components/common/tip";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import { BusyLabel } from "@/components/crew/agent-pill";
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


async function atLeast<T>(work: Promise<T>, ms = 480): Promise<T> {
  const [value] = await Promise.all([work, new Promise((r) => setTimeout(r, ms))]);
  return value;
}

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
      await atLeast(Promise.resolve(), remote ? 280 : 700);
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
      await atLeast(Promise.resolve(), 420);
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
  const anim = { initial: { opacity: 0, y: 6 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 }, transition: { duration: 0.2 } };
  const sampleLinks = (
    <div className="flex flex-wrap items-center gap-x-1 gap-y-1 text-[12.5px] text-subtle">
      <Sparkles className="mr-1 size-3.5" /> Try a sample:
      {SAMPLES.map((x) => (
        <button key={x.id} type="button" className="rounded-md px-1.5 py-1 font-medium text-[#13865c] hover:bg-rise-soft" onClick={() => trySample(x.id)}>
          {x.label}
        </button>
      ))}
    </div>
  );

  return (
    <div className={embedded ? "" : "mx-auto max-w-[1240px] px-4 py-8 sm:px-8"}>
      <PageHeader
        title="CV & Match"
        sub="Compare your resume with a job, add only the skills you really have, and download a better resume."
        actions={
          <span className="inline-flex items-center gap-2 text-[12.5px] text-subtle">
            <AgentAvatar agent="rise" size="xs" mood={busy ? "working" : "idle"} />
            Rise · Career Coach
          </span>
        }
      />

      <section className="mt-6 rounded-xl border border-line bg-white">
        <Stepper step={step} onBack={(n) => (n < step ? setStep(n) : undefined)} canJump={!!first} />

        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div key="s1" {...anim} className="flex min-h-[calc(100dvh-16rem)] flex-col">
              <div className="grid flex-1 grid-cols-1 lg:grid-cols-2 lg:divide-x lg:divide-line">
                <div className="flex flex-col gap-3 p-5 sm:p-6">
                  <div className="flex items-baseline justify-between">
                    <h2 className="text-[14px] font-semibold text-ink">Your resume</h2>
                    <span className="text-[12px] text-subtle">PDF, Word or paste</span>
                  </div>
                  {(sources.profile || sources.saved) && (
                    <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Resume source">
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
                    className={cn("flex items-center gap-3 rounded-lg border border-dashed px-3.5 py-3 transition", drag ? "border-rise bg-rise-soft" : "border-line bg-cream-2/60")}
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-white text-ink-2">{fileName ? <FileText className="size-4" /> : <UploadCloud className="size-4" />}</span>
                    <div className="min-w-0 flex-1 leading-tight">
                      <p className="truncate text-[13px] font-medium text-ink">{reading ? "Reading your file" : fileName ?? "Drop a PDF or Word file here"}</p>
                      <p className="mt-0.5 truncate text-[12px] text-subtle">{reading ? "This happens on your device" : source === "profile" ? "Edit below for this match. Your profile is not changed." : fileName ? "Text was read. You can edit it below." : "Or paste your resume text below"}</p>
                    </div>
                    <button className={cn(btn.secondary, btn.sm)} onClick={() => fileRef.current?.click()} disabled={reading}>
                      {source === "profile" ? "Upload file" : fileName ? "Change" : "Choose file"}
                    </button>
                  </div>
                  {loading ? (
                    <div className="min-h-72 flex-1 animate-pulse rounded-lg border border-line bg-cream-2" aria-label="Loading your resume" />
                  ) : (
                    <textarea
                      value={resumeText}
                      onChange={(e) => setResumeText(e.target.value)}
                      placeholder={"Paste your resume text here.\n\nTip: use headings like Skills, Experience, Projects, Education."}
                      className="min-h-72 w-full flex-1 resize-none rounded-lg border border-line bg-white p-3.5 text-[13px] leading-relaxed text-ink outline-none transition placeholder:text-subtle/70 focus:border-rise/60 focus:ring-4 focus:ring-rise/15"
                      aria-label="Resume text"
                    />
                  )}
                  {resumeText.trim().length > 30 && (
                    <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-subtle">
                      <span className="mr-auto">Download this resume as a clean, ATS friendly file</span>
                      <button type="button" className={cn(btn.secondary, btn.sm)} disabled={!!dl} onClick={() => download("pdf", parseResume(resumeText))}>
                        <Download className="size-3.5" /> {dl === "pdf" ? "Making PDF" : "PDF"}
                      </button>
                      <button type="button" className={cn(btn.secondary, btn.sm)} disabled={!!dl} onClick={() => download("docx", parseResume(resumeText))}>
                        <FileType2 className="size-3.5" /> {dl === "docx" ? "Making Word" : "Word"}
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-3 border-t border-line p-5 sm:p-6 lg:border-t-0">
                  <div className="flex items-baseline justify-between">
                    <h2 className="text-[14px] font-semibold text-ink">Job post</h2>
                    <span className="text-[12px] text-subtle">Pick an open role or paste the full post</span>
                  </div>
                  {openRoles.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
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
                    className="min-h-80 w-full flex-1 resize-none rounded-lg border border-line bg-white p-3.5 text-[13px] leading-relaxed text-ink outline-none transition placeholder:text-subtle/70 focus:border-rise/60 focus:ring-4 focus:ring-rise/15"
                    aria-label="Job post text"
                  />
                </div>
              </div>

              {error && (
                <p role="alert" className="mx-5 mb-4 flex items-start gap-2 rounded-lg border border-bad/20 bg-bad/5 px-3.5 py-2.5 text-[13px] text-bad sm:mx-6">
                  <CircleAlert className="mt-0.5 size-4 shrink-0" /> {error}
                </p>
              )}
              <Footer>
                <div className="flex flex-col gap-1">
                  {sampleLinks}
                  <span className="flex items-center gap-1.5 text-[12px] text-subtle">
                    <Lock className="size-3" /> {embedded ? "Only you see this. Rise reads it just to check the match." : "Your resume stays in this browser. Nothing is uploaded."}
                  </span>
                </div>
                <button className={cn(primary, "h-10 px-5")} disabled={!canCheck || !!busy} onClick={check}>
                  {busy === "check" ? <BusyLabel agent="rise">Rise is reading</BusyLabel> : (<>Check my match <ArrowRight className="size-4" /></>)}
                </button>
              </Footer>
            </motion.div>
          )}

          {step === 2 && first && (
            <motion.div key="s2" {...anim} className="flex min-h-[calc(100dvh-16rem)] flex-col">
              <div className="grid flex-1 grid-cols-1 lg:grid-cols-[300px_1fr] lg:divide-x lg:divide-line">
                <aside className="flex flex-col items-center p-6 text-center">
                  <MatchRing value={first.match} size={132} stroke={10} color="#22b07d" label="match" />
                  <p className="mt-4 text-[14px] font-semibold text-ink">{SAY(first.match)}</p>
                  <dl className="mt-5 w-full divide-y divide-line rounded-lg border border-line text-left text-[13px]">
                    <Stat dot="bg-ok" label="Matched" n={first.matched.length} />
                    <Stat dot="bg-warn" label="Unclear" n={first.unclear.length} />
                    <Stat dot="bg-bad" label="Missing" n={first.missing.length} />
                  </dl>
                  <p className="mt-5 flex items-start gap-2 text-left text-[12px] leading-relaxed text-subtle">
                    <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-[#13865c]" />
                    <span>
                      <b className="font-semibold text-ink-2">Rise only adds what you confirm.</b> Pick &quot;I have this&quot; only if it is true. The rest can go to your learning plan.
                    </span>
                  </p>
                </aside>

                <div className="min-w-0">
                  {first.matched.length > 0 && (
                    <div className="border-b border-line px-5 py-4 sm:px-6">
                      <GroupTitle icon={<Check className="size-3.5 text-ok" strokeWidth={2.6} />} title="Matched" count={first.matched.length} sub="Clearly shown on your resume" />
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {first.matched.map((r) => (
                          <span key={r.skill.id} className="inline-flex h-7 items-center gap-1.5 rounded-md border border-line bg-cream-2/60 px-2.5 text-[12.5px] font-medium text-ink-2" title={r.reason}>
                            <Check className="size-3 text-ok" strokeWidth={3} /> {r.skill.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  <SkillGroup tone="amber" title="Unclear" sub="Mentioned weakly. Make it clear if it is true." items={first.unclear} decisions={decisions} setDecisions={setDecisions} />
                  <SkillGroup tone="red" title="Missing" sub="Not found on your resume" items={first.missing} decisions={decisions} setDecisions={setDecisions} />
                  {!first.unclear.length && !first.missing.length && (
                    <p className="px-6 py-8 text-[13px] text-subtle">Nothing to add. Your resume already shows every skill this job asks for.</p>
                  )}
                </div>
              </div>
              <Footer>
                <p className="text-[13px] text-subtle">
                  {additions.length + learnIds.length === 0 ? (
                    "Choose at least one skill above to continue"
                  ) : (
                    <>
                      <b className="font-semibold text-ink">{additions.length}</b> to add · <b className="font-semibold text-ink">{learnIds.length}</b> to learn
                    </>
                  )}
                </p>
                <div className="flex gap-2">
                  <button className={btn.secondary} onClick={() => setStep(1)}>
                    <ArrowLeft className="size-4" /> Back
                  </button>
                  <button className={cn(primary, "h-9 px-4")} disabled={!!busy || (!additions.length && !learnIds.length)} onClick={rewrite}>
                    {busy === "rewrite" ? <BusyLabel agent="rise">Rise is writing</BusyLabel> : (<>Rewrite my resume <ArrowRight className="size-4" /></>)}
                  </button>
                </div>
              </Footer>
            </motion.div>
          )}

          {step === 3 && first && second && before && after && (
            <motion.div key="s3" {...anim} className="flex min-h-[calc(100dvh-16rem)] flex-col">
              <div className="flex flex-col gap-4 border-b border-line px-5 py-5 sm:px-6 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-5">
                  <div className="flex items-baseline gap-3 tabular-nums">
                    <span className="text-[22px] font-semibold text-subtle">{first.match}%</span>
                    <ArrowRight className="size-4 self-center text-subtle" />
                    <span className="text-[34px] font-semibold leading-none tracking-tight text-[#13865c]">{second.match}%</span>
                  </div>
                  <div className="border-l border-line pl-5">
                    <h2 className="text-[15px] font-semibold text-ink">Your better resume is ready</h2>
                    <p className="mt-0.5 text-[12.5px] text-subtle">
                      {second.match >= first.match ? `+${second.match - first.match} points` : "No change"} · {countAdded(after)} {countAdded(after) === 1 ? "addition" : "additions"} you confirmed. Added lines are highlighted.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button className={cn(primary, "h-9 px-4")} onClick={() => download("pdf")} disabled={!!dl}>
                    <Download className="size-4" /> {dl === "pdf" ? "Making PDF" : "Download PDF"}
                  </button>
                  <button className={btn.secondary} onClick={() => download("docx")} disabled={!!dl}>
                    <FileType2 className="size-4" /> {dl === "docx" ? "Making Word file" : "Download Word"}
                  </button>
                </div>
              </div>

              <div className="grid flex-1 grid-cols-1 bg-cream-2/60 lg:grid-cols-2 lg:divide-x lg:divide-line">
                <div className="p-5 sm:p-6">
                  <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-subtle">Before · your original</p>
                  <ResumePaper resume={before} />
                </div>
                <div className="border-t border-line p-5 sm:p-6 lg:border-t-0">
                  <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.08em] text-[#13865c]">After · added lines in green</p>
                  <ResumePaper resume={after} highlight />
                </div>
              </div>

              {learnIds.length > 0 && (
                <div className="border-t border-line px-5 py-5 sm:px-6">
                  <h3 className="flex items-center gap-2 text-[14px] font-semibold text-ink">
                    <BookOpen className="size-4 text-subtle" /> Your learning plan
                  </h3>
                  <p className="mt-0.5 text-[12.5px] text-subtle">Skills you want to learn. Add them to your resume once you can show them.</p>
                  <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {buildLearningPlan(learnIds).map((w) => (
                      <div key={w.title} className="border-l-2 border-line pl-4">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#13865c]">{w.week}</p>
                        <p className="mt-0.5 text-[13.5px] font-semibold text-ink">{w.title}</p>
                        <ul className="mt-2 space-y-1.5">
                          {w.items.map((it) => (
                            <li key={it} className="flex gap-2 text-[12.5px] leading-snug text-ink-2">
                              <span className="mt-1.5 size-1 shrink-0 rounded-full bg-ink/40" /> {it}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Footer>
                <span className="flex items-center gap-2 text-[12.5px] text-subtle">
                  <ShieldCheck className="size-4 text-[#13865c]" /> Rise added only what you confirmed. AI can make mistakes, so read every line.
                </span>
                <div className="flex gap-2">
                  <button className={btn.secondary} onClick={() => setStep(2)}>
                    <ArrowLeft className="size-4" /> Change choices
                  </button>
                  <button className={btn.ghost} onClick={reset}>
                    <RotateCcw className="size-3.5" /> Start over
                  </button>
                </div>
              </Footer>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}

function Footer({ children }: { children: React.ReactNode }) {
  return <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-b-xl border-t border-line bg-cream-2/95 px-5 py-3 backdrop-blur sm:px-6">{children}</div>;
}

function Stepper({ step, onBack, canJump }: { step: Step; onBack: (n: Step) => void; canJump: boolean }) {
  return (
    <ol className="flex items-stretch gap-1 overflow-x-auto border-b border-line px-3 scrollbar-none sm:px-4" aria-label="Steps">
      {STEPS.map((s) => {
        const done = s.n < step;
        const active = s.n === step;
        return (
          <li key={s.n} className="flex">
            <button
              onClick={() => canJump && onBack(s.n as Step)}
              disabled={!done || !canJump}
              aria-current={active ? "step" : undefined}
              className={cn(
                "relative flex h-12 items-center gap-2 whitespace-nowrap px-3 text-[13px] font-medium transition-colors",
                active ? "text-ink" : done ? "text-ink-2 hover:text-ink" : "text-subtle",
              )}
            >
              <span className={cn("grid size-5 place-items-center rounded-full text-[11px] font-semibold", active ? "bg-rise text-white" : done ? "bg-ink/10 text-ink-2" : "border border-line text-subtle")}>
                {done ? <Check className="size-3" strokeWidth={3} /> : s.n}
              </span>
              {s.label}
              {active && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-rise" />}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

const chip = (on: boolean) =>
  cn(
    "inline-flex h-8 items-center rounded-md border px-3 text-[12.5px] font-medium transition",
    on ? "border-rise/60 bg-rise-soft text-[#13865c]" : "border-line bg-white text-ink-2 hover:bg-cream-2",
  );

function Stat({ dot, label, n }: { dot: string; label: string; n: number }) {
  return (
    <div className="flex items-center gap-2 px-3 py-2">
      <span className={cn("size-2 rounded-full", dot)} />
      <dt className="text-ink-2">{label}</dt>
      <dd className="ml-auto font-semibold tabular-nums text-ink">{n}</dd>
    </div>
  );
}

function GroupTitle({ icon, title, count, sub }: { icon: React.ReactNode; title: string; count?: number; sub: string }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
      {icon}
      <h3 className="text-[13.5px] font-semibold text-ink">
        {title}
        {count !== undefined && <span className="ml-1.5 font-normal text-subtle tabular-nums">{count}</span>}
      </h3>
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
    <div className="border-b border-line last:border-b-0">
      <div className="px-5 pt-4 sm:px-6">
        <GroupTitle icon={tone === "amber" ? <CircleHelp className="size-4 text-warn" /> : <CircleX className="size-4 text-bad" />} title={title} count={items.length} sub={sub} />
      </div>
      <ul className="mt-2 divide-y divide-line">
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
            <li key={r.skill.id} className={cn("px-5 py-3.5 sm:px-6", d && "bg-cream-2/60")}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-[14px] font-semibold text-ink">
                    {r.skill.name}
                    <span className="rounded border border-line px-1.5 py-px text-[10.5px] font-medium text-subtle">{r.importance === "must" ? "Required" : "Preferred"}</span>
                  </p>
                  <p className="mt-0.5 text-[12.5px] leading-snug text-subtle">{r.reason}</p>
                </div>
                <div className="inline-flex overflow-hidden rounded-lg border border-line bg-white text-[12.5px] font-medium">
                  <button
                    onClick={() => set(d?.kind === "have" ? undefined : { kind: "have", proof: "" })}
                    aria-pressed={d?.kind === "have"}
                    className={cn("inline-flex h-8 items-center gap-1.5 px-3 transition", d?.kind === "have" ? "bg-rise text-white" : "text-ink-2 hover:bg-cream-2")}
                  >
                    {d?.kind === "have" ? <Check className="size-3.5" strokeWidth={3} /> : <Plus className="size-3.5" />} I have this, add it
                  </button>
                  <button
                    onClick={() => set(d?.kind === "learn" ? undefined : { kind: "learn" })}
                    aria-pressed={d?.kind === "learn"}
                    className={cn("inline-flex h-8 items-center gap-1.5 border-l border-line px-3 transition", d?.kind === "learn" ? "bg-ink text-white" : "text-ink-2 hover:bg-cream-2")}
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
                      className="h-9 w-full rounded-lg border border-line bg-white px-3 pr-9 text-[13px] text-ink outline-none placeholder:text-subtle/70 focus:border-rise/60 focus:ring-4 focus:ring-rise/15"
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
      <div className="h-1" />
    </div>
  );
}
