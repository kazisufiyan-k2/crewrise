"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Check, Clock3, EyeOff, FileCheck2, FileText, Flag, ListOrdered, Package, Pencil, Send, Sparkles, Target } from "lucide-react";
import { Suspense, useState } from "react";
import { PageHeader, Card, CardHeader, EmptyState } from "@/components/app/page-header";
import { btn } from "@/components/app/btn";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import { AgentPill } from "@/components/crew/agent-pill";
import { MatchRing, MatchPill } from "@/components/common/match-ring";
import { ReasonList, WhyButton } from "@/components/common/why-button";
import { PersonAvatar } from "@/components/common/person-avatar";
import { ConfirmAction } from "@/components/common/confirm-action";
import { Pill } from "@/components/common/status";
import { Skeleton } from "@/components/ui/skeleton";
import { FlowBar } from "@/components/hire/flow-bar";
import { AskEmailAction } from "@/components/hire/links";
import { portfolioOf } from "@/lib/hire/portfolio";
import { Clock } from "@/components/hire/ago";
import { useCurrentRun, useHire, useHydrated } from "@/hooks/use-hire";
import { assignmentFor } from "@/lib/hire/closing";
import { editTest, formatTest, sendTest, setNotes, togglePick } from "@/lib/hire/store";
import { PASS_MARK } from "@/lib/hire/templates";
import type { HireRun, Recipient } from "@/lib/hire/types";
import { cn } from "@/lib/utils";

export default function WorkTestPage() {
  return (
    <Suspense fallback={null}>
      <WorkTest />
    </Suspense>
  );
}

const INNER = [
  { t: "Your notes", s: "What they should prove" },
  { t: "Scout formats", s: "A clear, fair task" },
  { t: "You pick and send", s: "Who gets the test" },
  { t: "Answers and grades", s: "Proof grades blind" },
];

function innerStep(r: HireRun) {
  if (r.phase === "test-notes" || r.phase === "test-formatting") return r.phase === "test-formatting" ? 1 : 0;
  if (r.phase === "test-ready") return 2;
  if (r.phase === "test-out") return 3;
  return 4;
}

function WorkTest() {
  const ready = useHydrated();
  const run = useCurrentRun();

  if (!ready) return <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-8"><Skeleton className="h-96 rounded-3xl" /></div>;
  const reached = run && !["planning", "plan-review", "plan-rejected", "searching", "verifying", "shortlist"].includes(run.phase);
  if (!run || !reached) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-8">
        {run && <FlowBar run={run} className="mb-6" />}
        <PageHeader title="Work test" sub="Test real work, not words. Scout writes the task, Proof grades it blind." />
        <div className="mt-8">
          <EmptyState
            icon={<FileCheck2 className="size-5" />}
            title={run ? "The work test comes after the shortlist" : "No hire in progress"}
            text={run ? `${run.title} is at an earlier step. Finish it first.` : "Start a hire on Home. The work test is written for its shortlist."}
            action={
              <Link href={run ? `/app/workspace/${run.id}` : "/app"} className={btn.primary}>
                {run ? "Back to the hire" : "Start a new hire"}
              </Link>
            }
          />
        </div>
      </div>
    );
  }
  return <WorkTestFlow run={run} />;
}

function WorkTestFlow({ run }: { run: HireRun }) {
  const hire = useHire();
  const [confirm, setConfirm] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const reached = innerStep(run);
  const [nav, setNav] = useState<{ phase: string; view: number } | null>(null);
  const step = nav && nav.phase === run.phase ? nav.view : reached;
  const setView = (view: number) => setNav({ phase: run.phase, view });
  const task = run.test.task;
  const p = run.phase;
  const recips = run.test.recipients;
  const graded = recips.filter((r) => r.status === "graded");
  const shown = recips.find((r) => r.id === sel && r.status === "graded") ?? graded[graded.length - 1];
  const editable = p === "test-notes";

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-6 sm:px-8">
      <FlowBar
        run={run}
        handles={["format", "send-test"]}
        onAction={(k) => (k === "format" ? formatTest(run.id) : setConfirm(true))}
        className="sticky top-[4.5rem] z-20 mb-6"
      />
      <PageHeader title="Work test" sub="Test real work, not words. Scout writes the task, Proof grades it blind." actions={<Pill tone="gray">{run.title}</Pill>} />

      <ol className="mt-6 grid grid-cols-4 gap-2 rounded-2xl border border-line bg-white p-2 shadow-soft" aria-label="Work test steps" data-testid="wt-steps">
        {INNER.map((s, i) => {
          const done = i < reached && i !== step;
          const now = i === step;
          return (
            <li key={s.t} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5", now && "bg-cream")}>
              <span className={cn("grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-semibold", done ? "bg-ok text-white" : now ? "bg-ink text-white" : "border border-line bg-white text-subtle")}>
                {done ? <Check className="size-4" strokeWidth={3} /> : i + 1}
              </span>
              <span className="hidden min-w-0 sm:block">
                <span className={cn("block truncate text-[13.5px] font-semibold", done || now ? "text-ink" : "text-subtle")}>{s.t}</span>
                <span className="block truncate text-[12px] text-subtle">{s.s}</span>
              </span>
            </li>
          );
        })}
      </ol>
      <div className="mt-3 flex items-center justify-between">
        <button type="button" className={btn.secondary} disabled={step === 0} onClick={() => setView(Math.max(0, step - 1))}>
          Back
        </button>
        <button
          type="button"
          className={btn.primary}
          disabled={step >= 3 || (step === 0 && (!run.test.notes.trim() || p === "test-formatting")) || (step === 2 && p === "test-ready" && !run.test.picked.length)}
          onClick={() => {
            if (step === 0) {
              if (p === "test-notes" || !task) return formatTest(run.id);
              return setView(2);
            }
            if (step === 1) return setView(2);
            if (step === 2 && p === "test-ready") return setConfirm(true);
            setView(Math.min(3, step + 1));
          }}
        >
          Next
        </button>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-5">
          {/* notes */}
          {step === 0 && (
            <Card className="p-6">
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-xl bg-cream">
                  <Flag className="size-4" />
                </span>
                <div>
                  <h2 className="text-[16px] font-semibold text-ink">What should the candidate prove?</h2>
                  <p className="text-[12.5px] text-subtle">Skills or a small project in your own words. Rough notes are fine.</p>
                </div>
              </div>
              <textarea
                value={run.test.notes}
                onChange={(e) => setNotes(run.id, e.target.value)}
                readOnly={!editable}
                rows={5}
                className="mt-5 w-full resize-none rounded-2xl border border-line bg-cream/40 p-4 font-mono text-[13.5px] leading-relaxed text-ink outline-none focus:border-brand/40 focus:ring-4 focus:ring-brand/8 read-only:opacity-70"
                aria-label="Work test notes"
                data-testid="wt-notes"
              />
              <div className="mt-4 flex flex-wrap items-center gap-2 text-[12.5px] text-subtle">
                <AgentAvatar agent="scout" size="xs" mood={p === "test-formatting" ? "working" : "idle"} />
                {p === "test-formatting" ? (
                  <AgentPill agent="scout" size="sm">
                    Scout is turning this into Goal, Steps, Deliverable and Time
                  </AgentPill>
                ) : (
                  <span>Scout turns this into Goal, Steps, Deliverable and Time</span>
                )}
              </div>
            </Card>
          )}

          {step === 1 && p === "test-formatting" && (
            <Card className="flex items-center gap-5 p-6">
              <AgentAvatar agent="scout" size="lg" mood="working" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="h-3.5 w-3/4" />
                <Skeleton className="h-3.5 w-2/3" />
              </div>
            </Card>
          )}

          {/* formatted task */}
          {task && step >= 1 && p !== "test-formatting" && (
            <Card className="overflow-hidden" data-testid="wt-task">
              <div className="border-b border-line bg-gradient-to-br from-scout-soft via-white to-white p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="flex items-center gap-1.5 text-[12px] font-semibold text-scout">
                      <Sparkles className="size-3.5" /> Formatted by Scout from your notes
                    </p>
                    <h2 className="mt-1.5 text-[22px] font-semibold tracking-[-0.03em] text-ink">{task.title}</h2>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12.5px] font-semibold text-ink shadow-soft">
                    <Clock3 className="size-3.5" /> {task.time}
                  </span>
                </div>
              </div>
              {step <= 2 ? (
                <div className="grid gap-6 p-6 md:grid-cols-2">
                  <Block icon={<Target className="size-4" />} title="Goal">
                    <p className="text-[13.5px] leading-relaxed text-ink-2">{task.goal}</p>
                  </Block>
                  <Block icon={<Package className="size-4" />} title="Deliverable">
                    <p className="text-[13.5px] leading-relaxed text-ink-2">{task.deliverable}</p>
                  </Block>
                  <Block icon={<ListOrdered className="size-4" />} title="Steps" className="md:col-span-2">
                    <ol className="space-y-2">
                      {task.steps.map((s, i) => (
                        <li key={s} className="flex gap-3 rounded-xl bg-cream/60 px-3 py-2.5 text-[13.5px] text-ink-2">
                          <span className="grid size-5 shrink-0 place-items-center rounded-full bg-white font-mono text-[11px] font-semibold text-ink shadow-soft">{i + 1}</span>
                          {s}
                        </li>
                      ))}
                    </ol>
                  </Block>
                  <Block icon={<Check className="size-4" />} title="How Proof will grade" className="md:col-span-2">
                    <Rubric task={task} />
                  </Block>
                  <div className="md:col-span-2">
                    <button className={cn(btn.ghost, btn.sm, "-ml-3")} onClick={() => editTest(run.id)}>
                      <Pencil className="size-3.5" /> Edit notes
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-6 py-4 text-[12.5px] text-subtle">
                  <span>{task.steps.length} steps</span>
                  <span>{task.rubric.length} rubric items</span>
                  <span>Sent to {recips.length}</span>
                  {run.test.sentAt && (
                    <span>
                      at <Clock at={run.test.sentAt} />
                    </span>
                  )}
                </div>
              )}
            </Card>
          )}

          {/* results */}
          {step >= 3 && recips.length > 0 && (
            <AnimatePresence mode="wait">
              {shown?.grade ? (
                <motion.div key={shown.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <GradeCard run={run} r={shown} />
                </motion.div>
              ) : (
                <motion.div key="wait" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <Card className="flex items-center gap-5 p-6">
                    <AgentAvatar agent="proof" size="lg" mood="thinking" />
                    <div>
                      <p className="text-[15px] font-semibold text-ink">Proof grades each answer as it arrives</p>
                      <p className="mt-1 text-[13px] text-subtle">Name and photo are hidden. Scores follow the rubric above.</p>
                    </div>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>

        {/* recipients */}
        <aside className="space-y-4">
          <Card className="overflow-hidden" data-testid="wt-recipients">
            <CardHeader
              title={recips.length ? "Who got the test" : "Who gets the test"}
              sub={
                recips.length
                  ? `${recips.filter((r) => r.status !== "sent").length} of ${recips.length} answered · ${graded.length} graded`
                  : p === "test-ready"
                    ? `${run.test.picked.length} of ${run.candidates.length} picked`
                    : "Shortlist from Scout and Proof"
              }
            />
            <ul className="mt-3 border-t border-line">
              {(recips.length ? run.candidates.filter((c) => recips.some((r) => r.id === c.id)) : run.candidates).map((c) => {
                const r = recips.find((x) => x.id === c.id);
                const v = run.verify[c.id];
                const on = run.test.picked.includes(c.id);
                if (!r) {
                  const canPick = p === "test-ready";
                  return (
                    <li key={c.id} className="border-b border-line last:border-0">
                      <div className={cn("px-5 py-3", !on && canPick && "opacity-60")}>
                        <button
                          type="button"
                          disabled={!canPick}
                          onClick={() => togglePick(run.id, c.id)}
                          className={cn("flex w-full items-center gap-3 text-left transition", canPick ? "hover:bg-transparent" : "cursor-default")}
                          aria-pressed={on}
                        >
                          <span className={cn("grid size-5 shrink-0 place-items-center rounded-md border", canPick && on ? "border-ink bg-ink text-white" : "border-line bg-white")}>
                            {canPick && on && <Check className="size-3.5" strokeWidth={3} />}
                          </span>
                          <PersonAvatar initials={c.initials} hue={c.hue} size={30} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13.5px] font-medium text-ink">{c.name}</span>
                            <span className="block truncate text-[11.5px] text-subtle">{v ? `${v.badge} · ${v.verified}/${v.total} claims` : c.headline}</span>
                          </span>
                          <MatchPill value={c.match} />
                        </button>
                        <div className="mt-1.5 pl-8">
                          <ContactHint c={c} />
                        </div>
                      </div>
                    </li>
                  );
                }
                const token = assignmentFor(c.id, hire)?.token;
                return <RecipientRow key={c.id} r={r} name={c.name} initials={c.initials} hue={c.hue} active={shown?.id === c.id} onClick={() => setSel(c.id)} token={token} />;
              })}
            </ul>
            {p === "test-ready" && (
              <div className="border-t border-line bg-cream/50 px-5 py-3.5">
                <button className={cn(btn.secondary, "w-full")} disabled={!run.test.picked.length} onClick={() => setConfirm(true)} data-testid="send-test">
                  <Send className="size-4" /> Send test to {run.test.picked.length}
                </button>
              </div>
            )}
          </Card>
          <ul className="space-y-2 px-1 text-[12.5px] text-subtle">
            {["Same task and time limit for everyone", "Name, photo and college hidden while grading", "Every score lists its reasons"].map((t) => (
              <li key={t} className="flex gap-2">
                <EyeOff className="mt-0.5 size-3.5 shrink-0" /> {t}
              </li>
            ))}
          </ul>
        </aside>
      </div>

      <ConfirmAction
        open={confirm}
        onOpenChange={setConfirm}
        title={`Send the work test to ${run.test.picked.length} candidate${run.test.picked.length === 1 ? "" : "s"}?`}
        description={`Each person gets "${task?.title ?? "the task"}" with a 2 day deadline and a submit link. If Resend is not configured, you get an email preview instead. Proof reviews the repo after they submit.`}
        confirmLabel="Yes, send work test"
        onConfirm={() => sendTest(run.id)}
        details={
          <ul className="space-y-1.5 rounded-2xl border border-line bg-cream/50 p-3">
            {run.candidates
              .filter((c) => run.test.picked.includes(c.id))
              .map((c) => (
                <li key={c.id} className="flex items-center justify-between text-[13px]">
                  <span className="flex items-center gap-2 font-medium text-ink">
                    <PersonAvatar initials={c.initials} hue={c.hue} size={22} /> {c.name}
                  </span>
                  <MatchPill value={c.match} />
                </li>
              ))}
          </ul>
        }
      />
    </div>
  );
}

const STATUS_TONE = { sent: "gray", submitted: "brand", grading: "proof", graded: "green" } as const;

function RecipientRow({ r, name, initials, hue, active, onClick, token }: { r: Recipient; name: string; initials: string; hue: number; active: boolean; onClick: () => void; token?: string }) {
  const steps: { k: Recipient["status"]; label: string }[] = [
    { k: "sent", label: "Sent" },
    { k: "submitted", label: "Submitted" },
    { k: "graded", label: "Graded" },
  ];
  const order = { sent: 0, submitted: 1, grading: 1, graded: 2 }[r.status];
  const score = r.grade?.score;
  return (
    <li className="border-b border-line last:border-0" data-testid={`recipient-${r.id}`} data-status={r.status}>
      <button type="button" onClick={onClick} disabled={r.status !== "graded"} className={cn("w-full px-5 py-3 text-left transition", active ? "bg-cream/70" : "hover:bg-cream/40", r.status !== "graded" && "cursor-default")}>
        <span className="flex items-center gap-3">
          <PersonAvatar initials={initials} hue={hue} size={30} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13.5px] font-medium text-ink">{name}</span>
            <span className="block truncate text-[11.5px] text-subtle">
              {r.status === "sent" && (token ? `Waiting · /submit/${token}` : "Waiting for the answer")}
              {r.status === "submitted" && `Submitted · took ${r.timeTaken}`}
              {r.status === "grading" && "Proof is grading"}
              {r.status === "graded" && `Graded · took ${r.timeTaken}`}
            </span>
          </span>
          {score !== undefined ? (
            <Pill tone={score >= PASS_MARK ? "green" : "amber"}>{score >= PASS_MARK ? `Passed ${score}%` : `Review ${score}%`}</Pill>
          ) : (
            <Pill tone={STATUS_TONE[r.status]} dot>
              {r.status === "grading" ? "Grading" : r.status === "submitted" ? "Submitted" : "Sent"}
            </Pill>
          )}
        </span>
        <span className="mt-2.5 flex items-center gap-1 pl-[42px]">
          {steps.map((s, i) => (
            <span key={s.k} className="flex flex-1 items-center gap-1">
              <span className={cn("h-1 flex-1 rounded-full", i <= order ? (i === 2 ? "bg-ok" : "bg-ink/60") : "bg-ink/8", r.status === "grading" && i === 2 && "animate-pulse bg-proof/60")} />
            </span>
          ))}
        </span>
      </button>
    </li>
  );
}

function GradeCard({ run, r }: { run: HireRun; r: Recipient }) {
  const c = run.candidates.find((x) => x.id === r.id)!;
  const g = r.grade!;
  const pass = g.score >= PASS_MARK;
  return (
    <Card className="overflow-hidden" data-testid="grade-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-4">
        <div className="flex items-center gap-3">
          <PersonAvatar initials={c.initials} hue={c.hue} size={40} />
          <div>
            <p className="text-[15px] font-semibold text-ink">{c.name}</p>
            <p className="text-[12.5px] text-subtle">
              Submitted {r.submittedAt ? <Clock at={r.submittedAt} /> : ""} · took {r.timeTaken}
            </p>
          </div>
        </div>
        <Link href={`/app/candidates/${c.id}`} className={cn(btn.secondary, btn.sm)}>
          Open profile
        </Link>
      </div>
      <div className="grid gap-6 p-6 md:grid-cols-[200px_1fr]">
        <div className="flex flex-col items-center justify-center rounded-3xl bg-gradient-to-b from-ok/8 to-transparent p-4">
          <MatchRing value={g.score} size={160} stroke={13} label="score" />
          <p className="mt-3 text-[13px] font-semibold text-ink">{pass ? "Passed" : "Needs your review"}</p>
          <p className="flex items-center gap-1 text-[12px] text-subtle">
            <EyeOff className="size-3.5" /> Graded blind by Proof
          </p>
        </div>
        <div>
          <div className="flex items-center justify-between">
            <p className="flex items-center gap-2 text-[15px] font-semibold text-ink">
              <AgentAvatar agent="proof" size="sm" /> Proof&apos;s checks
            </p>
            <WhyButton reasons={g.reasons} title={`Why ${g.score}%?`} />
          </div>
          <ul className="mt-4 space-y-2">
            {g.checks.map((ck) => (
              <li key={ck.text} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5 text-[13.5px]">
                {ck.ok === "warn" ? (
                  <span className="grid size-6 place-items-center rounded-full bg-warn/12 text-warn">
                    <AlertTriangle className="size-3.5" />
                  </span>
                ) : (
                  <span className="grid size-6 place-items-center rounded-full bg-ok/12 text-ok">
                    <Check className="size-3.5" strokeWidth={3} />
                  </span>
                )}
                <span className="text-ink-2">{ck.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="grid gap-5 border-t border-line bg-cream/40 p-6 md:grid-cols-2">
        <div>
          <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-subtle">Reasons by rubric</p>
          <ReasonList reasons={g.reasons} />
        </div>
        <div>
          {r.review && (
            <div className="mb-4 space-y-2 text-[13px] text-ink-2">
              <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-subtle">Proof on this submission</p>
              <p>{r.review.summary}</p>
              <p><b className="text-ink">Right. </b>{r.review.right.join(" · ")}</p>
              <p><b className="text-ink">Missing. </b>{r.review.missing.join(" · ")}</p>
              <p><b className="text-ink">Code. </b>{r.review.issues.join(" · ")}</p>
              <ol className="list-decimal space-y-1 pl-4">
                {r.review.questions.map((q) => (
                  <li key={q.q}>
                    {q.q}
                    <span className="block text-[12px] text-subtle">Why we ask this. {q.why}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.12em] text-subtle">Their answer</p>
          <div className="flex flex-wrap gap-2">
            {(r.files ?? []).map((f) => (
              <span key={f} className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-2.5 py-1.5 text-[12.5px] text-ink-2">
                <FileText className="size-3.5 text-rise" /> {f}
              </span>
            ))}
          </div>
          {r.note && <p className="mt-3 rounded-2xl bg-white p-3 text-[13px] leading-relaxed text-ink-2">{r.note}</p>}
        </div>
      </div>
    </Card>
  );
}

function Rubric({ task }: { task: NonNullable<HireRun["test"]["task"]> }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {task.rubric.map((r) => (
        <div key={r.item} className="rounded-xl border border-line p-3">
          <div className="flex justify-between text-[13px]">
            <span className="font-medium text-ink">{r.item}</span>
            <span className="font-mono text-subtle">{r.weight}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink/6">
            <div className="h-full rounded-full bg-scout" style={{ width: `${r.weight * 2.5}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

function Block({ icon, title, children, className }: { icon: React.ReactNode; title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      <p className="mb-2.5 flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-subtle">
        <span className="grid size-6 place-items-center rounded-lg bg-cream text-ink">{icon}</span>
        {title}
      </p>
      {children}
    </div>
  );
}

function ContactHint({ c }: { c: import("@/lib/types").Candidate }) {
  const hire = useHire();
  const p = portfolioOf(c, hire.contacts[c.id]);
  if (p.email) {
    return <span className="mt-0.5 block truncate text-[11px] text-[#2b6ea3]">Work-test notice will go to {p.email}</span>;
  }
  return (
    <span className="mt-1 block" onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
      <AskEmailAction c={c} portfolio={p} className="inline-block" />
    </span>
  );
}
