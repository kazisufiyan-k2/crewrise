"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Activity, ArrowRight, Hourglass, ListChecks, Briefcase } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { PageHeader, Card, CardHeader } from "@/components/app/page-header";
import { btn } from "@/components/app/btn";
import { Skeleton } from "@/components/ui/skeleton";
import { AgentPill } from "@/components/crew/agent-pill";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import { Pill } from "@/components/common/status";
import { FlowBar } from "@/components/hire/flow-bar";
import { RunSheet } from "@/components/hire/run-sheet";
import { ActorAvatar, actorName } from "@/components/hire/actor";
import { Ago, Clock } from "@/components/hire/ago";
import { useData } from "@/hooks/use-data";
import { useHire, useHydrated } from "@/hooks/use-hire";
import { eventsStreamUrl, getOffice, isLiveApi } from "@/lib/api";
import { AGENTS } from "@/lib/agents";
import { TODAY_LIMITS } from "@/lib/mock";
import { activeRun, desks, runStatus, type Desk } from "@/lib/hire/store";
import type { RunEvent } from "@/lib/hire/types";
import type { ActivityItem } from "@/lib/types";
import { cn } from "@/lib/utils";

const MOOD = {
  idle: { pulse: false, tone: "text-subtle" },
  working: { pulse: true, tone: "text-ink" },
  needs: { pulse: true, tone: "text-[#a86a00]" },
  done: { pulse: false, tone: "text-ok" },
} as const;

function AgentCard({ d, i }: { d: Desk; i: number }) {
  const a = AGENTS[d.agent];
  const m = MOOD[d.mood];
  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: i * 0.05 }}
      className={cn("flex flex-col rounded-3xl border bg-white p-5 shadow-soft", d.mood === "needs" ? "border-warn/40" : "border-line")}
      data-testid={`desk-${d.agent}`}
      data-mood={d.mood}
    >
      <div className="flex items-start gap-3">
        <AgentAvatar agent={d.agent} size="lg" mood={d.mood === "working" ? "working" : d.mood === "needs" ? "thinking" : d.mood === "done" ? "active" : "idle"} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[15px] font-semibold tracking-tight text-ink">{a.name}</h3>
            <AgentPill agent={d.agent} pulse={m.pulse} size="sm">
              {d.status}
            </AgentPill>
          </div>
          <p className="mt-0.5 text-[12px] text-subtle">{a.role}</p>
        </div>
      </div>

      <dl className="mt-4 space-y-3 text-[13px]">
        <div>
          <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">Doing</dt>
          <dd className="mt-0.5 leading-relaxed text-ink-2">{d.doing}</dd>
        </div>
        <div className="flex items-start gap-2 rounded-2xl bg-cream px-3 py-2.5">
          <Briefcase className="mt-0.5 size-3.5 shrink-0 text-subtle" />
          <div className="min-w-0">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">For</dt>
            <dd className="truncate font-medium text-ink">{d.opening ?? (d.agent === "rise" ? "Students" : "No hire running")}</dd>
          </div>
        </div>
        <div className={cn("flex items-start gap-2 rounded-2xl px-3 py-2.5", d.mood === "needs" ? "bg-warn/8" : "bg-cream")}>
          <Hourglass className={cn("mt-0.5 size-3.5 shrink-0", d.mood === "needs" ? "text-warn" : "text-subtle")} />
          <div className="min-w-0">
            <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">Waiting on</dt>
            <dd className={cn("font-medium", m.tone === "text-subtle" ? "text-ink" : m.tone)}>{d.waitingOn}</dd>
          </div>
        </div>
      </dl>

      {d.last && (
        <p className="mt-3 text-[12px] leading-snug text-subtle">
          Last: {d.last.text} · <Ago at={d.last.at} />
        </p>
      )}

      <div className="mt-auto flex justify-end pt-4">
        {d.href && d.action && (
          <Link href={d.href} className={cn(d.mood === "needs" ? btn.primary : btn.secondary, btn.sm)}>
            {d.action} <ArrowRight className="size-3.5" />
          </Link>
        )}
      </div>
    </motion.article>
  );
}

export default function OfficePage() {
  const ready = useHydrated();
  const s = useHire();
  const { data } = useData(getOffice);
  const [sheet, setSheet] = useState<string | null>(null);
  const [live, setLive] = useState<RunEvent[]>([]);
  const run = activeRun(s);
  const list = useMemo(() => desks(s), [s]);
  const runs = useMemo(() => [...s.runs].sort((a, b) => b.createdAt - a.createdAt), [s.runs]);
  const feed = useMemo(
    () =>
      [...live, ...s.runs.flatMap((r) => r.events.map((e) => ({ ...e, run: r.title })))]
        .sort((a, b) => b.at - a.at)
        .slice(0, 16) as (RunEvent & { run?: string })[],
    [s.runs, live],
  );

  useEffect(() => {
    const url = eventsStreamUrl();
    if (!isLiveApi() || !url) return;
    const src = new EventSource(url);
    const onItem = (ev: MessageEvent) => {
      try {
        const d = JSON.parse(ev.data) as Partial<ActivityItem>;
        if (!d?.text) return;
        const item: RunEvent = { id: d.id || `live-${Date.now()}`, by: d.agent || "captain", text: d.text, at: Date.now(), tool: d.tool };
        setLive((p) => [item, ...p].slice(0, 12));
      } catch {
        /* ignore malformed SSE payloads */
      }
    };
    src.addEventListener("activity", onItem);
    src.onmessage = onItem;
    return () => src.close();
  }, []);

  const needs = list.filter((d) => d.mood === "needs").length;
  const working = list.filter((d) => d.mood === "working").length;

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-8">
      {ready && run && run.phase !== "done" && <FlowBar run={run} className="mb-6" />}
      <PageHeader title="AI Office" sub="Which agent is doing what, for which hire, and what each one is waiting on." />

      <div className="mt-6 space-y-5">
        {!ready ? (
          <Skeleton className="h-28 rounded-3xl" />
        ) : (
          <Card className="overflow-hidden" data-testid="office-summary">
            <div className="flex flex-col gap-5 p-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <p className="text-[15px] font-semibold tracking-tight text-ink">
                  {run && run.phase !== "done" ? run.title : "No hire is running"}
                </p>
                <p className="mt-1.5 text-[13px] text-subtle">
                  <b className="font-semibold text-ink">{working}</b> working
                  <span className="mx-1.5 text-line">·</span>
                  <b className="font-semibold text-ink">{needs}</b> waiting for you
                  <span className="mx-1.5 text-line">·</span>
                  <b className="font-semibold text-ink">{list.length - working - needs}</b> idle or done
                </p>
              </div>
              <div className="grid min-w-0 flex-1 grid-cols-2 gap-3 sm:grid-cols-4 lg:max-w-xl">
                {TODAY_LIMITS.map((l) => (
                  <div key={l.k} className="rounded-xl bg-cream px-3 py-2">
                    <p className="text-[11px] font-medium text-subtle">{l.k} today</p>
                    <p className="mt-0.5 font-mono text-[13px] font-semibold tabular-nums text-ink">
                      {l.v}
                      <span className="font-medium text-subtle">/{l.max}</span>
                    </p>
                  </div>
                ))}
              </div>
            </div>
            <div className="border-t border-line bg-cream/70 px-5 py-3">
              <ol className="flex flex-wrap items-center gap-2" aria-label="Handoff">
                {list
                  .filter((d) => d.agent !== "rise")
                  .map((d, i) => (
                    <li key={d.agent} className="flex items-center gap-2">
                      {i > 0 && <ArrowRight className="size-3.5 text-subtle/60" />}
                      <span className={cn("inline-flex items-center gap-2 rounded-full border bg-white py-1 pl-1 pr-2.5", d.mood === "working" ? "border-ink/20" : "border-line")}>
                        <AgentAvatar agent={d.agent} size="xs" mood={d.mood === "working" ? "working" : d.mood === "needs" ? "thinking" : "idle"} />
                        <span className="text-[12.5px] font-medium text-ink">{AGENTS[d.agent].name}</span>
                        <span className={cn("text-[11px]", MOOD[d.mood].tone)}>{d.status}</span>
                      </span>
                    </li>
                  ))}
                <li className="flex items-center gap-2">
                  <ArrowRight className="size-3.5 text-subtle/60" />
                  <span className={cn("inline-flex items-center gap-2 rounded-full border py-1 pl-1.5 pr-2.5", needs ? "border-warn/40 bg-warn/8" : "border-line bg-white")}>
                    <span className="grid size-5 place-items-center rounded-full bg-ink text-[8px] font-semibold text-white">You</span>
                    <span className="text-[12.5px] font-medium text-ink">You</span>
                    <span className={cn("text-[11px]", needs ? "text-[#a86a00]" : "text-subtle")}>{needs ? "Needed" : "Approve"}</span>
                  </span>
                </li>
              </ol>
            </div>
          </Card>
        )}

        <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
          <div className="min-w-0 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              {!ready ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[300px] rounded-3xl" />) : list.map((d, i) => <AgentCard key={d.agent} d={d} i={i} />)}
            </div>

            <Card id="runs" className="scroll-mt-24 overflow-hidden" data-testid="runs-list">
              <CardHeader
                title={
                  <span className="flex items-center gap-2">
                    <ListChecks className="size-4" /> Runs
                  </span>
                }
                sub="Click a run to see the task, every step and the result."
              />
              <ul className="mt-3 divide-y divide-line border-t border-line">
                {ready &&
                  runs.map((r) => {
                    const st = runStatus(r);
                    return (
                      <li key={r.id}>
                        <button onClick={() => setSheet(r.id)} className="flex w-full items-center gap-3 px-5 py-3 text-left transition hover:bg-cream/50">
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13.5px] font-semibold text-ink">{r.title}</span>
                            <span className="block truncate text-[12px] text-subtle">{r.events.length} steps · {r.request}</span>
                          </span>
                          <Pill tone={st.tone} dot>
                            {st.label}
                          </Pill>
                          <Ago at={r.createdAt} className="w-20 text-right text-[11.5px] text-subtle" />
                        </button>
                      </li>
                    );
                  })}
              </ul>
            </Card>

            <Card>
              <CardHeader title="Agent score vs manual score" sub="Proof's work test score compared with a human reviewer on the same answers." right={<Pill tone="amber">Sample data</Pill>} />
              <div className="space-y-3 p-5">
                {(data?.evalSample ?? []).map((r) => (
                  <div key={r.name} className="grid grid-cols-[92px_1fr_64px] items-center gap-3 text-[12.5px]">
                    <span className="text-ink-2">{r.name}</span>
                    <div className="space-y-1">
                      <div className="h-2 overflow-hidden rounded-full bg-ink/5">
                        <div className="h-full rounded-full bg-proof" style={{ width: `${r.agent}%` }} />
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-ink/5">
                        <div className="h-full rounded-full bg-ink/70" style={{ width: `${r.manual}%` }} />
                      </div>
                    </div>
                    <span className={cn("text-right font-mono", Math.abs(r.agent - r.manual) > 10 ? "text-bad" : "text-subtle")}>
                      {r.agent > r.manual ? "+" : ""}
                      {r.agent - r.manual}
                    </span>
                  </div>
                ))}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                  <div className="flex gap-4 text-[12px] text-subtle">
                    <span className="flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-proof" /> Proof
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-ink/70" /> Human reviewer
                    </span>
                  </div>
                  <p className="text-[12.5px] text-ink-2">
                    <b className="font-semibold">Sample accuracy:</b> 5 of 6 within 10 points
                  </p>
                </div>
              </div>
            </Card>
          </div>

          <Card className="flex max-h-[860px] flex-col overflow-hidden" data-testid="activity-feed">
            <CardHeader
              title={
                <span className="flex items-center gap-2">
                  <Activity className="size-4" /> Activity
                </span>
              }
              right={
                <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-subtle">
                  <span className={cn("size-2 rounded-full", working ? "animate-pulse bg-ok" : "bg-subtle/40")} />
                  {working ? "Agents working" : "Quiet"}
                </span>
              }
            />
            <ul className="scrollbar-thin mt-2 flex-1 space-y-0.5 overflow-y-auto px-3 pb-3">
              {ready &&
                feed.map((f) => (
                  <li key={f.id} className="flex gap-2.5 rounded-2xl p-2.5 hover:bg-cream">
                    <ActorAvatar by={f.by} size="xs" className="mt-0.5" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-[12.5px] leading-snug text-ink-2">
                        <b className="font-semibold text-ink">{actorName(f.by)}</b> {f.text}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-subtle">
                        <Clock at={f.at} className="font-mono" />
                        {f.run && <span className="truncate">· {f.run}</span>}
                      </span>
                    </span>
                  </li>
                ))}
            </ul>
          </Card>
        </div>
      </div>
      <RunSheet runId={sheet} onOpenChange={(o) => !o && setSheet(null)} />
    </div>
  );
}
