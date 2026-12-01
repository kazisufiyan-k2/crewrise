"use client";

import { Check, HelpCircle, Info, Minus } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import { AGENTS } from "@/lib/agents";
import type { AgentId, Reason } from "@/lib/types";
import { cn } from "@/lib/utils";

export function ReasonList({ reasons, className }: { reasons: Reason[]; className?: string }) {
  return (
    <ul className={cn("space-y-2", className)}>
      {reasons.map((r, i) => (
        <li key={i} className="flex gap-2.5 text-[13px] leading-snug text-ink-2">
          <span
            className={cn(
              "mt-px grid size-4.5 shrink-0 place-items-center rounded-full",
              r.kind === "plus" && "bg-ok/12 text-ok",
              r.kind === "minus" && "bg-bad/10 text-bad",
              r.kind === "info" && "bg-brand-soft text-brand",
            )}
          >
            {r.kind === "plus" ? <Check className="size-3" strokeWidth={3} /> : r.kind === "minus" ? <Minus className="size-3" strokeWidth={3} /> : <Info className="size-3" strokeWidth={3} />}
          </span>
          <span>{r.text}</span>
        </li>
      ))}
    </ul>
  );
}

export function WhyButton({
  reasons,
  agent = "proof",
  title = "Why this decision?",
  className,
  label = "Why?",
}: {
  reasons: Reason[];
  agent?: AgentId;
  title?: string;
  className?: string;
  label?: string;
}) {
  const a = AGENTS[agent];
  return (
    <Popover>
      <PopoverTrigger
        className={cn(
          "inline-flex h-7 items-center gap-1 rounded-full border border-line bg-white px-2.5 text-xs font-medium text-ink-2 transition hover:border-ink/20 hover:bg-cream hover:text-ink data-[popup-open]:border-brand/40 data-[popup-open]:bg-brand-soft data-[popup-open]:text-brand",
          className,
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <HelpCircle className="size-3.5" />
        {label}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 rounded-2xl border-0 p-4 shadow-float ring-1 ring-ink/8" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center gap-2.5">
          <AgentAvatar agent={agent} size="sm" />
          <div className="leading-tight">
            <p className="text-[13px] font-semibold text-ink">{title}</p>
            <p className="text-[11px] text-subtle">
              Reasoning by {a.name} · {a.role}
            </p>
          </div>
        </div>
        <ReasonList reasons={reasons} />
        <p className="mt-3 border-t border-line pt-2.5 text-[11px] text-subtle">
          AI can be wrong. You make the final call.
        </p>
      </PopoverContent>
    </Popover>
  );
}
