"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUp, Check, CheckCircle2, History, ListChecks, MessageSquareText, Route, ShieldCheck, Trash2, Users, XCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import { AgentPill } from "@/components/crew/agent-pill";
import { WhyButton } from "@/components/common/why-button";
import { MatchPill, scoreColor } from "@/components/common/match-ring";
import { PersonAvatar } from "@/components/common/person-avatar";
import { Pill, badgeTone } from "@/components/common/status";
import { CrustdataBadge, OlostepBadge } from "@/components/common/source-badges";
import { ConfirmAction } from "@/components/common/confirm-action";
import { Card } from "@/components/app/page-header";
import { btn } from "@/components/app/btn";
import { FlowBar } from "@/components/hire/flow-bar";
import { RegisteredMini } from "@/components/hire/registered";
import { RunSummary } from "@/components/hire/run-sheet";
import { ActorAvatar, actorName } from "@/components/hire/actor";
import { Ago, Clock } from "@/components/hire/ago";
import { useHire, useHydrated } from "@/hooks/use-hire";
import { AGENTS } from "@/lib/agents";
import { approvePlan, discardRun, findRun, nextAction, rejectPlan, sendNote, setActive } from "@/lib/hire/store";
import type { HireRun, Phase, RunMessage } from "@/lib/hire/types";
import type { AgentId } from "@/lib/types";
import { cn } from "@/lib/utils";

function Bubble({ m, chips }: { m: RunMessage; chips?: string[] }) {
  if (m.from === "owner") {
    return (
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-end gap-1.5">
        <div className="max-w-[85%] rounded-[20px] rounded-br-md bg-ink px-4 py-2.5 text-[13.5px] leading-relaxed whitespace-pre-line text-white shadow-soft">{m.text}</div>
        {chips && (
          <div className="flex flex-wrap justify-end gap-1.5">
            {chips.map((c) => (
              <span key={c} className="rounded-full border border-line bg-white px-2 py-0.5 text-[11px] font-medium text-ink-2">
                {c}
              </span>
            ))}
          </div>
        )}
      </motion.div>
    );
  }
  const a = AGENTS[m.from];
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="flex gap-2.5">
      <AgentAvatar agent={m.from} size="md" />
      <div className="min-w-0 max-w-[88%]">
        <p className="mb-1 flex items-baseline gap-1.5 text-[12px]">
          <span className="font-semibold text-ink">{a.name}</span>
          <span className="text-subtle">{a.role}</span>
          <Clock at={m.at} className="ml-auto font-mono text-[10.5px] text-subtle/80" />
        </p>
        <div className="rounded-[20px] rounded-tl-md border border-line bg-white px-4 py-3 text-[13.5px] leading-relaxed text-ink-2 shadow-soft">
          {m.text}
          {m.steps && (
            <ol className="mt-3 space-y-1.5">
              {m.steps.map((s, i) => (
                <li key={s.label} className="flex items-center gap-2 rounded-xl bg-cream/80 px-2.5 py-1.5 text-[12.5px]">
                  <span className="grid size-5 place-items-center rounded-full bg-white font-mono text-[10.5px] font-semibold text-ink shadow-soft">{i + 1}</span>
                  <span className="flex-1 text-ink-2">{s.label}</span>
                  <AgentAvatar agent={s.agent} size="xs" />
                </li>
              ))}
            </ol>
          )}
          {m.chips && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {m.chips.map((c) => (
                <span key={c} className="rounded-full bg-scout-soft px-2 py-0.5 text-[11.5px] font-medium text-scout">
                  {c}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

const WORKER: Partial<Record<Phase, AgentId>> = {
  planning: "captain",
  searching: "scout",
  verifying: "proof",
  "test-formatting": "scout",
  "test-out": "proof",
  "offer-drafting": "captain",
};

const CREW: AgentId[] = ["scout", "proof", "captain"];

function crewLine(id: AgentId, phase: Phase, worker?: AgentId): string {
  if (worker === id) {
    if (id === "scout") return phase.startsWith("test") ? "Formatting" : "Searching";
    if (id === "proof") return phase === "test-out" ? "Waiting" : "Checking";
    return phase === "offer-drafting" ? "Drafting" : phase === "plan-review" ? "Waiting" : "Planning";
  }
  if (id === "scout") return phase === "plan-review" || phase === "planning" ? "Standing by" : "Ready";
  if (id === "proof") return phase === "planning" || phase === "plan-review" || phase === "searching" ? "Standing by" : "Ready";
  return "Listening";
}

function CrewThinking({ phase, worker }: { phase: Phase; worker?: AgentId }) {
  return (
    <ul className="mt-2 flex h-10 items-center gap-1 overflow-x-auto" data-testid="crew-thinking" aria-label="Agent status">
      {CREW.map((id) => {
        const active = worker === id;
        const a = AGENTS[id];
        return (
          <li
            key={id}
            className={cn(
              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-1.5",
              active ? "bg-white shadow-soft ring-1 ring-line" : "opacity-70",
            )}
          >
            <AgentAvatar agent={id} size="xs" mood={active ? "working" : "idle"} />
            <span className="whitespace-nowrap text-[11.5px] leading-none">
              <span className={cn("font-semibold", active ? "text-ink" : "text-ink-2")}>{a.name}</span>
              {active && <span className="text-subtle"> · {crewLine(id, phase, worker)}</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function autoTab(r: HireRun) {
  if (r.phase === "planning" || r.phase === "plan-review" || r.phase === "plan-rejected") return "plan";
  if (r.phase === "searching" && !r.found) return "skills";
  return "candidates";
}

export default function WorkspacePage() {
  const { id } = useParams<{ id: string }>();
  const ready = useHydrated();
  const s = useHire();
  const run = findRun(s, id);

  useEffect(() => {
    if (run && !run.seed) setActive(run.id);
  }, [run]);

  if (!ready) {
    return (
      <div className="grid h-[calc(100dvh-4rem)] gap-0 md:grid-cols-[minmax(300px,400px)_1fr] lg:grid-cols-[420px_1fr]">
        <div className="space-y-4 border-r border-line p-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex gap-3">
              <Skeleton className="size-9 rounded-full" />
              <Skeleton className="h-16 flex-1 rounded-2xl" />
            </div>
          ))}
        </div>
        <div className="p-6">
          <Skeleton className="h-9 w-96 rounded-full" />
          <Skeleton className="mt-6 h-64 rounded-3xl" />
        </div>
      </div>
    );
  }

  if (!run || run.seed) return <FinishedRun run={run} id={id} />;
  return <LiveWorkspace run={run} />;
}

function FinishedRun({ run, id }: { run?: HireRun; id: string }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-8">
      {run ? (
        <Card className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <Pill tone="green" dot>
                {run.seed?.status ?? "Done"}
              </Pill>
              <h1 className="mt-2 text-[22px] font-semibold tracking-[-0.03em] text-ink">{run.title}</h1>
              <p className="text-[12.5px] text-subtle">
                Finished run · <Ago at={run.createdAt} />
              </p>
            </div>
            <Link href={`/app?template=${run.openingId}`} className={btn.primary}>
              Start a new hire for this role
            </Link>
          </div>
          <div className="mt-6">
            <RunSummary run={run} />
          </div>
        </Card>
      ) : (
        <Card className="p-8 text-center">
          <p className="text-[17px] font-semibold text-ink">This hire is not here</p>
          <p className="mt-2 text-[13.5px] text-subtle">It may have been cancelled. Run id: {id}</p>
          <Link href="/app" className={cn(btn.primary, "mt-5")}>
            Start a new hire
          </Link>
        </Card>
      )}
    </div>
  );
}

function LiveWorkspace({ run }: { run: HireRun }) {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [confirm, setConfirm] = useState<null | "approve" | "reject" | "discard">(null);
  const [manual, setManual] = useState<{ phase: Phase; found: number; tab: string } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const tab = manual && manual.phase === run.phase && manual.found === run.found ? manual.tab : autoTab(run);
  const worker = WORKER[run.phase];
  const next = nextAction(run);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [run.messages.length, worker]);

  const send = () => {
    const text = input.trim();
    if (!text) return;
    setInput("");
    sendNote(run.id, text);
  };

  const p = run.phase;
  const planDone = p !== "planning";
  const listVisible = run.found > 0;
  const stepState = (i: number): "done" | "now" | "todo" => {
    const after = (ph: Phase[]) => !ph.includes(p);
    const pre: Phase[] = ["planning", "plan-review", "plan-rejected"];
    if (i === 0) return run.skillsReady ? "done" : p === "searching" ? "now" : "todo";
    if (i === 1) return run.found === run.candidates.length && p !== "searching" && after(pre) ? "done" : p === "searching" && run.skillsReady ? "now" : "todo";
    if (i === 2) return after([...pre, "searching", "verifying"]) ? "done" : p === "verifying" ? "now" : "todo";
    if (i === 3) return run.test.task ? "done" : p === "test-notes" || p === "test-formatting" ? "now" : "todo";
    if (i === 4) return ["graded", "board", "interview", "offer-review", "offer-drafting", "done"].includes(p) ? "done" : p === "test-out" ? "now" : "todo";
    return p === "done" ? "done" : p === "plan-review" || p === "test-ready" || p === "offer-review" ? "now" : "todo";
  };

  return (
    <div className="flex h-[calc(100dvh-4rem)] flex-col">
      <div className="border-b border-line bg-cream-2/20 px-3 py-2.5 sm:px-4">
        <FlowBar run={run} handles={["approve-plan"]} onAction={() => setConfirm("approve")} />
      </div>
      <div className="grid min-h-0 flex-1 md:grid-cols-[minmax(300px,400px)_1fr] lg:grid-cols-[minmax(360px,420px)_1fr]">
        {/* LEFT: chat */}
        <section className="flex min-h-0 flex-col border-r border-line bg-cream-2/30" aria-label="Agent chat">
          <div className="border-b border-line px-5 py-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[14.5px] font-semibold text-ink" data-testid="run-title">
                  {run.title}
                </p>
                <p className="text-[12px] text-subtle">
                  {run.pay} · started <Ago at={run.createdAt} />
                </p>
              </div>
              <button onClick={() => setConfirm("discard")} className={cn(btn.ghost, btn.sm)} aria-label="Cancel this hire">
                <Trash2 className="size-3.5" /> Cancel hire
              </button>
            </div>
            <CrewThinking phase={p} worker={worker} />
          </div>

          <div ref={scroller} className="scrollbar-thin flex-1 space-y-5 overflow-y-auto px-5 py-5" data-testid="chat">
            <Bubble m={{ id: "req", from: "owner", text: run.request, at: run.createdAt }} chips={[run.location, run.pay]} />
            {run.messages.map((m) => (
              <Bubble key={m.id} m={m} />
            ))}
            <AnimatePresence>
              {worker && (
                <motion.div key={worker} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-2.5">
                  <AgentAvatar agent={worker} size="md" mood="working" />
                  <AgentPill agent={worker}>{next.label}</AgentPill>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="m-3 rounded-2xl border border-line bg-white p-1.5 shadow-soft focus-within:border-brand/40"
          >
            <div className="flex items-center gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Add a note for Captain, e.g. prefer people who speak Gujarati"
                className="h-10 flex-1 bg-transparent px-3 text-[13.5px] outline-none placeholder:text-subtle/70"
                aria-label="Message Captain"
              />
              <button type="submit" disabled={!input.trim()} className="grid size-9 place-items-center rounded-xl bg-ink text-white transition hover:bg-ink-2 disabled:opacity-40" aria-label="Send to Captain">
                <ArrowUp className="size-4" />
              </button>
            </div>
          </form>
        </section>

        {/* RIGHT: work panel */}
        <section className="relative flex min-h-0 flex-col bg-white" aria-label="Agent work">
          <Tabs value={tab} onValueChange={(v) => setManual({ phase: run.phase, found: run.found, tab: String(v) })} className="flex min-h-0 flex-1 flex-col gap-0">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-2.5">
              <TabsList className="h-9! rounded-xl bg-cream p-1">
                <TabsTrigger value="plan" className="rounded-lg px-3 text-[13px]">
                  <Route /> Plan
                </TabsTrigger>
                <TabsTrigger value="skills" className="rounded-lg px-3 text-[13px]">
                  <ListChecks /> Skills
                </TabsTrigger>
                <TabsTrigger value="candidates" className="rounded-lg px-3 text-[13px]">
                  <Users /> Candidates <span className="rounded-full bg-ink/8 px-1.5 text-[11px]">{listVisible ? run.found : "–"}</span>
                </TabsTrigger>
                <TabsTrigger value="questions" className="rounded-lg px-3 text-[13px]">
                  <MessageSquareText /> Questions
                </TabsTrigger>
                <TabsTrigger value="activity" className="rounded-lg px-3 text-[13px]">
                  <History /> Activity <span className="rounded-full bg-ink/8 px-1.5 text-[11px]">{run.events.length}</span>
                </TabsTrigger>
              </TabsList>
            </div>

            <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-5 pb-32 pt-5">
              <TabsContent value="plan">
                {!planDone ? (
                  <Pending agent="captain" text="Captain is turning your request into a plan" />
                ) : (
                  <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-soft" data-testid="plan">
                    <div className="flex items-center justify-between border-b border-line px-5 py-4">
                      <div>
                        <p className="text-[15px] font-semibold text-ink">Plan for {run.role}</p>
                        <p className="text-[12.5px] text-subtle">{p === "plan-review" ? "Waiting for your approval" : p === "plan-rejected" ? "Sent back by you" : "Approved by you"}</p>
                      </div>
                      <WhyButton
                        agent="captain"
                        title="Why this plan?"
                        reasons={[
                          { kind: "info", text: "Scout finds and ranks people against a checklist made from your words" },
                          { kind: "plus", text: "Proof checks public work before anyone gets a test" },
                          { kind: "info", text: "Tests and offers contact real people, so each one waits for you" },
                        ]}
                      />
                    </div>
                    <ol>
                      {run.plan.map((st, i) => {
                        const state = p === "plan-review" || p === "plan-rejected" ? "todo" : stepState(i);
                        return (
                          <li key={st.label} className="flex items-center gap-4 border-b border-line px-5 py-3.5 last:border-0">
                            <span
                              className={cn(
                                "grid size-7 shrink-0 place-items-center rounded-full text-[12px] font-semibold",
                                state === "done" ? "bg-ok text-white" : state === "now" ? "bg-ink text-white" : "border border-line text-subtle",
                              )}
                            >
                              {state === "done" ? <Check className="size-3.5" strokeWidth={3} /> : i + 1}
                            </span>
                            <span className="flex-1 text-[13.5px] font-medium text-ink">{st.label}</span>
                            <span className="flex items-center gap-2 text-[12px] text-subtle">
                              <AgentAvatar agent={st.agent} size="xs" /> {AGENTS[st.agent].name}
                            </span>
                            <Pill tone={state === "done" ? "green" : state === "now" ? "brand" : "gray"} className="w-[74px] justify-center">
                              {state === "done" ? "Done" : state === "now" ? "Now" : "Next"}
                            </Pill>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="skills">
                {!run.skillsReady ? (
                  <Pending agent="scout" text={p === "searching" ? "Scout is building the skills checklist" : "Scout starts after you approve the plan"} busy={p === "searching"} />
                ) : (
                  <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-soft">
                    <div className="border-b border-line px-5 py-4">
                      <p className="text-[15px] font-semibold text-ink">Skills checklist</p>
                      <p className="text-[12.5px] text-subtle">Made by Scout from your request</p>
                    </div>
                    <ul>
                      {run.skills.map((sk) => (
                        <li key={sk.skill} className="flex items-center gap-4 border-b border-line px-5 py-3.5 last:border-0">
                          <span className={cn("grid size-6 place-items-center rounded-lg", sk.level === "Must have" ? "bg-ink text-white" : "border border-line text-subtle")}>
                            <Check className="size-3.5" strokeWidth={3} />
                          </span>
                          <span className="flex-1">
                            <span className="block text-[13.5px] font-medium text-ink">{sk.skill}</span>
                            <span className="block text-[12px] text-subtle">{sk.why}</span>
                          </span>
                          <Pill tone={sk.level === "Must have" ? "brand" : "gray"}>{sk.level}</Pill>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </TabsContent>

              <TabsContent value="candidates">
                {!listVisible ? (
                  <Pending agent="scout" text={p === "searching" ? "Scout is searching Crustdata and resumes" : "Scout searches after you approve the plan"} busy={p === "searching"} />
                ) : (
                  <>
                    <div className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-white px-4 py-2.5 text-[12.5px] text-subtle shadow-soft">
                      <span className="font-medium text-ink">Sources</span>
                      <CrustdataBadge label={`Crustdata · ${run.candidates.filter((c) => c.source === "Crustdata").length}`} />
                      <Pill>Resumes · {run.candidates.filter((c) => c.source !== "Crustdata").length}</Pill>
                      <OlostepBadge label={`Olostep checks · ${Object.keys(run.verify).length} of ${run.candidates.length}`} />
                    </div>
                    <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-soft" data-testid="candidates">
                      <div className="grid grid-cols-[32px_1fr_130px_230px] items-center gap-4 border-b border-line bg-cream/60 px-5 py-2.5 text-[11.5px] font-semibold uppercase tracking-[0.1em] text-subtle max-md:hidden">
                        <span>#</span>
                        <span>Candidate</span>
                        <span>Match</span>
                        <span className="text-right">Proof check</span>
                      </div>
                      {run.candidates.map((c, i) => {
                        if (i >= run.found)
                          return (
                            <div key={c.id} className="flex items-center gap-4 border-b border-line px-5 py-3.5 last:border-0">
                              <Skeleton className="size-9 rounded-full" />
                              <Skeleton className="h-3.5 w-1/3" />
                            </div>
                          );
                        const v = run.verify[c.id];
                        return (
                          <motion.div
                            key={c.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="group grid grid-cols-[32px_1fr_auto] items-center gap-4 border-b border-line px-5 py-3.5 transition last:border-0 hover:bg-cream/50 md:grid-cols-[32px_1fr_130px_230px]"
                          >
                            <span className="font-mono text-[12px] text-subtle">{String(i + 1).padStart(2, "0")}</span>
                            <Link href={`/app/candidates/${c.id}`} className="flex min-w-0 items-center gap-3">
                              <PersonAvatar initials={c.initials} hue={c.hue} size={36} />
                              <span className="min-w-0">
                                <span className="flex items-center gap-2">
                                  <span className="truncate text-[13.5px] font-semibold text-ink group-hover:underline">{c.name}</span>
                                  {c.source === "Crustdata" ? <CrustdataBadge className="h-5 px-2 text-[10.5px]" label="Crustdata" /> : <Pill className="h-5 text-[10.5px]">{c.source === "RiseCrew" ? "RiseCrew" : "Resume"}</Pill>}
                                </span>
                                <span className="block truncate text-[12px] text-subtle">
                                  {c.headline} · {c.city} · {c.experience}
                                </span>
                                <RegisteredMini c={c} />
                              </span>
                            </Link>
                            <span className="hidden items-center gap-2 md:flex">
                              <span className="h-1.5 w-14 overflow-hidden rounded-full bg-ink/8">
                                <span className="block h-full rounded-full" style={{ width: `${c.match}%`, background: scoreColor(c.match) }} />
                              </span>
                              <MatchPill value={c.match} />
                            </span>
                            <span className="flex items-center justify-end gap-1.5">
                              {v ? (
                                <span className="flex items-center gap-1.5">
                                  <Pill tone={badgeTone(v.badge)}>{v.badge}</Pill>
                                  <span className="font-mono text-[11px] text-subtle">
                                    {v.verified}/{v.total}
                                  </span>
                                </span>
                              ) : p === "verifying" ? (
                                <AgentPill agent="proof" size="sm">
                                  Checking
                                </AgentPill>
                              ) : (
                                <Pill>Queued for Proof</Pill>
                              )}
                              <WhyButton reasons={c.why} agent="scout" title={`Why ${c.name.split(" ")[0]} is ranked #${i + 1}`} />
                            </span>
                          </motion.div>
                        );
                      })}
                    </div>
                  </>
                )}
              </TabsContent>

              <TabsContent value="questions">
                {!listVisible ? (
                  <Pending agent="scout" text="Scout writes screening questions with the search" busy={p === "searching"} />
                ) : (
                  <div className="grid gap-3 xl:grid-cols-2">
                    {run.questions.map((q, i) => (
                      <div key={q.q} className="rounded-2xl border border-line bg-white px-4 py-3.5 shadow-soft">
                        <p className="text-[11.5px] font-semibold uppercase tracking-[0.12em] text-subtle">
                          {i + 1} · {q.type}
                        </p>
                        <p className="mt-1.5 text-[14px] font-medium leading-snug text-ink">{q.q}</p>
                        <p className="mt-1.5 text-[13px] leading-snug text-subtle">
                          <span className="font-medium text-ink-2">Why we ask this. </span>
                          {q.checks}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="activity">
                <div className="rounded-3xl border border-line bg-white p-5 shadow-soft">
                  <ol className="relative space-y-4 before:absolute before:bottom-2 before:left-[13px] before:top-2 before:w-px before:bg-line">
                    {[...run.events].reverse().map((a) => (
                      <li key={a.id} className="relative flex items-start gap-3">
                        <ActorAvatar by={a.by} size="sm" className="ring-4 ring-white" />
                        <span className="flex-1 pt-0.5 text-[13px] text-ink-2">
                          <b className="font-semibold text-ink">{actorName(a.by)}</b> {a.text}
                          {a.tool && <span className="ml-2 rounded-full bg-cream px-1.5 py-0.5 font-mono text-[10.5px] text-ink-2">{a.tool}</span>}
                        </span>
                        <Clock at={a.at} className="pt-0.5 font-mono text-[11.5px] text-subtle" />
                      </li>
                    ))}
                  </ol>
                </div>
              </TabsContent>
            </div>
          </Tabs>

          {/* approval bar: only when the plan waits on the owner */}
          <AnimatePresence>
            {(p === "plan-review" || p === "plan-rejected") && (
              <motion.div
                initial={{ y: 80, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 80, opacity: 0 }}
                transition={{ type: "spring", stiffness: 260, damping: 28 }}
                className="absolute inset-x-4 bottom-4 z-10"
                data-testid="approval-bar"
              >
                <div className={cn("flex flex-col gap-3 rounded-[22px] border p-3 pl-4 shadow-float backdrop-blur-xl sm:flex-row sm:items-center", p === "plan-review" ? "border-warn/30 bg-white/95" : "border-bad/20 bg-[#fff5f4]/95")}>
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <AgentAvatar agent="captain" size="lg" />
                    <div className="min-w-0">
                      {p === "plan-review" ? (
                        <>
                          <p className="flex items-center gap-1.5 text-[13.5px] font-semibold text-ink">
                            <ShieldCheck className="size-4 text-warn" /> Approve the plan to start the search
                          </p>
                          <p className="truncate text-[12.5px] text-subtle">Scout and Proof only search and check. Nothing is sent to anyone.</p>
                        </>
                      ) : (
                        <>
                          <p className="flex items-center gap-1.5 text-[13.5px] font-semibold text-bad">
                            <XCircle className="size-4" /> Sent back by you
                          </p>
                          <p className="truncate text-[12.5px] text-subtle">Add a note for Captain on the left, then plan again.</p>
                        </>
                      )}
                    </div>
                  </div>
                  {p === "plan-review" && (
                    <div className="flex shrink-0 gap-2">
                      <button className={btn.danger} onClick={() => setConfirm("reject")}>
                        Send back
                      </button>
                      <button className={btn.primary} onClick={() => setConfirm("approve")} data-testid="approve-plan">
                        <CheckCircle2 className="size-4" /> Approve plan
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </div>

      <ConfirmAction
        open={confirm === "approve"}
        onOpenChange={(v) => !v && setConfirm(null)}
        title="Approve this plan?"
        description="Scout starts the search and Proof checks claims. Nothing is sent to candidates. Captain asks you again before the work test goes out."
        confirmLabel="Approve plan"
        onConfirm={() => approvePlan(run.id)}
      />
      <ConfirmAction
        open={confirm === "reject"}
        onOpenChange={(v) => !v && setConfirm(null)}
        title="Send the plan back?"
        description="Captain stops here. Nothing is searched or sent. Tell Captain what to change."
        confirmLabel="Send back"
        tone="danger"
        askReason
        onConfirm={(r) => rejectPlan(run.id, r)}
      />
      <ConfirmAction
        open={confirm === "discard"}
        onOpenChange={(v) => !v && setConfirm(null)}
        title="Cancel this hire?"
        description="The run and its steps are removed. Candidates already on the Hiring Board stay where they are."
        confirmLabel="Cancel hire"
        tone="danger"
        onConfirm={() => {
          discardRun(run.id);
          router.push("/app");
        }}
      />
    </div>
  );
}

function Pending({ agent, text, busy = true }: { agent: AgentId; text: string; busy?: boolean }) {
  return (
    <div className="rounded-3xl border border-line bg-white p-5 shadow-soft">
      <div className="mb-5 flex items-center gap-2.5 text-[13px] text-subtle">
        <AgentAvatar agent={agent} size="sm" mood={busy ? "working" : "idle"} />
        {text}
        {busy && (
          <AgentPill agent={agent} size="sm">
            {AGENTS[agent].busy}
          </AgentPill>
        )}
      </div>
      <div className={cn("space-y-3", !busy && "opacity-50")}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className={cn("size-9 rounded-full", !busy && "animate-none")} />
            <div className="flex-1 space-y-1.5">
              <Skeleton className={cn("h-3.5", !busy && "animate-none")} style={{ width: `${60 - i * 6}%` }} />
              <Skeleton className={cn("h-3 w-1/3", !busy && "animate-none")} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
