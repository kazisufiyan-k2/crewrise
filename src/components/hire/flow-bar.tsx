"use client";

import { useRouter } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { BusyLabel } from "@/components/crew/agent-pill";
import type { AgentId } from "@/lib/types";

function agentFromLabel(label: string): AgentId {
  const t = label.toLowerCase();
  if (t.includes("scout")) return "scout";
  if (t.includes("proof")) return "proof";
  if (t.includes("rise")) return "rise";
  return "captain";
}

import { btn } from "@/components/app/btn";
import { FLOW, beginTest, finishTests, formatTest, nextAction, openOffer, replan, stepHref, stepIndex, type NextAction } from "@/lib/hire/store";
import type { HireRun } from "@/lib/hire/types";
import { cn } from "@/lib/utils";

type Key = NextAction["key"];

/**
 * The hire's step bar. Shows where the owner is, what is done, and one primary
 * action for what comes next. Pages pass `onAction` for steps that need a
 * confirm dialog on that page.
 */
export function FlowBar({ run, onAction, handles = [], className }: { run: HireRun; onAction?: (key: Key) => void; handles?: Key[]; className?: string }) {
  const router = useRouter();
  const current = stepIndex(run);
  const done = run.phase === "done";
  const next = nextAction(run);

  const act = () => {
    if (next.key === "wait") return;
    if (onAction && handles.includes(next.key)) return onAction(next.key);
    switch (next.key) {
      case "go-test":
        beginTest(run.id);
        return router.push(`/app/work-test?run=${run.id}`);
      case "to-board":
        finishTests(run.id);
        return router.push(`/app/board?run=${run.id}`);
      case "go-offer":
        openOffer(run.id);
        return router.push(`/app/offer?run=${run.id}`);
      case "replan":
        return replan(run.id);
      case "format":
        formatTest(run.id);
        return router.push(next.href);
      default:
        return router.push(next.href);
    }
  };

  return (
    <div className={cn("rounded-2xl border border-line bg-white/95 p-2 shadow-soft backdrop-blur-xl", className)} data-testid="flow-bar">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center">
        <ol className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto scrollbar-thin" aria-label="Hiring steps">
          {FLOW.map((f, i) => {
            const isDone = done || i < current;
            const isNow = !done && i === current;
            const reachable = i <= current;
            return (
              <li key={f.key} className="flex shrink-0 items-center gap-1">
                {i > 0 && <span className={cn("h-px w-3 xl:w-5", i <= current ? "bg-ink/30" : "bg-line")} aria-hidden />}
                <button
                  type="button"
                  disabled={!reachable}
                  onClick={() => router.push(stepHref(run, i))}
                  aria-current={isNow ? "step" : undefined}
                  className={cn(
                    "flex h-9 items-center gap-2 rounded-xl px-2.5 text-[12.5px] font-medium transition disabled:cursor-default",
                    isNow ? "bg-cream text-ink" : isDone ? "text-ink-2 hover:bg-cream/60" : "text-subtle/70",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-5.5 shrink-0 place-items-center rounded-full text-[11px] font-semibold",
                      isDone ? "bg-ok text-white" : isNow ? "bg-ink text-white" : "border border-line bg-white text-subtle",
                    )}
                  >
                    {isDone ? <Check className="size-3" strokeWidth={3} /> : i + 1}
                  </span>
                  <span className={cn(isNow ? "inline" : "hidden xl:inline")}>{f.label}</span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line pt-2 lg:border-0 lg:pt-0">
          <p className="truncate pl-2 text-[12px] text-subtle lg:hidden 2xl:block 2xl:max-w-[220px] 2xl:text-right">
            <span className="font-medium text-ink-2">{run.role}</span> · {run.location}
          </p>
          <button
            type="button"
            onClick={act}
            disabled={next.key === "wait" || (next.key === "send-test" && !run.test.picked.length)}
            className={cn(btn.primary, "min-w-[170px]", next.busy && "bg-ink/80 disabled:opacity-100")}
            data-testid="flow-next"
          >
            {next.busy ? (
              <BusyLabel agent={agentFromLabel(next.label)}>{next.label}</BusyLabel>
            ) : (
              <>
                {next.label} <ArrowRight className="size-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
