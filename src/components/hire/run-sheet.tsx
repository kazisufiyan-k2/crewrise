"use client";

import Link from "next/link";
import { ArrowRight, CircleCheck, ClipboardList, Flag, ListOrdered } from "lucide-react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Pill } from "@/components/common/status";
import { btn } from "@/components/app/btn";
import { useHire } from "@/hooks/use-hire";
import { findRun, nextAction, runResult, runStatus, setActive, stepHref, stepIndex } from "@/lib/hire/store";
import type { HireRun } from "@/lib/hire/types";
import { cn } from "@/lib/utils";
import { ActorAvatar, actorName } from "./actor";
import { Ago, Clock } from "./ago";

/** Task, steps and result of one run. Used in the run drawer and for finished runs. */
export function RunSummary({ run, compact }: { run: HireRun; compact?: boolean }) {
  const st = runStatus(run);
  return (
    <div className="space-y-5">
      <section>
        <p className="mb-2 flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-subtle">
          <Flag className="size-3.5" /> Task given
        </p>
        <div className="rounded-2xl border border-line bg-cream/50 p-3.5">
          <p className="max-h-60 overflow-y-auto whitespace-pre-line text-[13.5px] leading-relaxed text-ink">{run.request}</p>
          {(run.location || run.pay) && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {run.location && <Pill>{run.location}</Pill>}
              {run.pay && <Pill>{run.pay}</Pill>}
            </div>
          )}
        </div>
      </section>
      <section>
        <p className="mb-2 flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-subtle">
          <ListOrdered className="size-3.5" /> Steps · {run.events.length}
        </p>
        <ol className={cn("relative space-y-3 overflow-y-auto pr-1 scrollbar-thin before:absolute before:bottom-2 before:left-[13px] before:top-2 before:w-px before:bg-line", compact ? "max-h-[46vh]" : "")}>
          {run.events.map((e) => (
            <li key={e.id} className="relative flex items-start gap-3">
              <ActorAvatar by={e.by} size="sm" className="ring-4 ring-white" />
              <span className="min-w-0 flex-1 pt-0.5 text-[13px] leading-snug text-ink-2">
                <b className="font-semibold text-ink">{actorName(e.by)}</b> {e.text}
                {e.tool && <span className="ml-1.5 rounded-full bg-cream px-1.5 py-0.5 font-mono text-[10.5px] text-ink-2">{e.tool}</span>}
              </span>
              <Clock at={e.at} className="pt-0.5 font-mono text-[11px] text-subtle" />
            </li>
          ))}
        </ol>
      </section>
      <section>
        <p className="mb-2 flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.12em] text-subtle">
          <CircleCheck className="size-3.5" /> {run.phase === "done" ? "Result" : "Where it stands"}
        </p>
        <div className={cn("rounded-2xl border p-3.5 text-[13.5px] leading-relaxed", st.tone === "green" ? "border-ok/25 bg-ok/5 text-ink" : "border-warn/25 bg-warn/5 text-ink")}>
          {runResult(run)}
        </div>
      </section>
    </div>
  );
}

/** Drawer that opens a run from Recent runs or the AI Office. */
export function RunSheet({ runId, onOpenChange }: { runId: string | null; onOpenChange: (open: boolean) => void }) {
  const s = useHire();
  const run = findRun(s, runId);
  const st = run ? runStatus(run) : null;
  const next = run && !run.seed ? nextAction(run) : null;
  return (
    <Sheet open={!!runId && !!run} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-[460px]!">
        {run && st && (
          <>
            <SheetHeader className="border-b border-line p-5 pr-12">
              <div className="flex items-center gap-2">
                <Pill tone={st.tone} dot>
                  {st.label}
                </Pill>
                <Ago at={run.createdAt} className="text-[12px] text-subtle" />
              </div>
              <SheetTitle className="mt-1.5 text-[18px] font-semibold tracking-tight text-ink">{run.title}</SheetTitle>
              <SheetDescription className="flex items-center gap-1.5 text-[12.5px] text-subtle">
                <ClipboardList className="size-3.5" />
                {run.seed ? "Finished run" : `Step ${stepIndex(run) + 1} of 6`}
              </SheetDescription>
            </SheetHeader>
            <div className="min-h-0 flex-1 overflow-y-auto p-5 scrollbar-thin">
              <RunSummary run={run} compact />
            </div>
            <div className="flex items-center justify-end gap-2 border-t border-line bg-cream/50 p-4">
              {run.seed ? (
                <Link href="/app/board" onClick={() => onOpenChange(false)} className={btn.secondary}>
                  Open Hiring Board
                </Link>
              ) : (
                <>
                  <Link href={`/app/workspace/${run.id}`} onClick={() => { setActive(run.id); onOpenChange(false); }} className={btn.secondary}>
                    Open workspace
                  </Link>
                  {next && run.phase !== "done" && (
                    <Link href={stepHref(run, stepIndex(run))} onClick={() => { setActive(run.id); onOpenChange(false); }} className={btn.primary}>
                      Continue <ArrowRight className="size-4" />
                    </Link>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
