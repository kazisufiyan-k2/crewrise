"use client";

import { PenLine, ShieldCheck, Users, X } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Tip } from "@/components/common/tip";
import { AgentAvatar } from "@/components/crew/agent-avatar";

const KEY = "risecrew-guide-dismissed";
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => listeners.delete(cb);
};
const read = () => {
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

const STEPS = [
  { icon: PenLine, t: "Describe the role", d: "Say who you need, in your own words." },
  { icon: Users, t: "Agents work", d: "Captain plans. Scout finds. Proof checks." },
  { icon: ShieldCheck, t: "You approve", d: "Nothing big happens without your OK." },
];

/** Dismissible 3 step guide. Shows once on first visit. */
export function FirstGuide() {
  const dismissed = useSyncExternalStore(subscribe, read, () => true);
  if (dismissed) return null;
  const close = () => {
    try {
      window.localStorage.setItem(KEY, "1");
    } catch {}
    listeners.forEach((l) => l());
  };
  return (
    <div className="relative mt-6 rounded-2xl border border-brand/20 bg-white p-4 shadow-soft" role="region" aria-label="How RiseCrew works">
      <div className="flex items-center justify-between gap-3 pb-3">
        <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-brand">
          <span className="flex -space-x-1.5">
            {(["captain", "scout", "proof"] as const).map((a) => (
              <AgentAvatar key={a} agent={a} size="xs" className="ring-2! ring-white!" />
            ))}
          </span>
          Start here · 3 steps
        </p>
        <Tip label="Dismiss guide" side="left">
          <button onClick={close} aria-label="Dismiss guide" className="grid size-7 place-items-center rounded-lg text-subtle transition hover:bg-cream hover:text-ink">
            <X className="size-4" />
          </button>
        </Tip>
      </div>
      <ol className="grid gap-2 sm:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.t} className="flex items-start gap-3 rounded-xl bg-cream/70 p-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white text-brand shadow-soft">
              <s.icon className="size-4" />
            </span>
            <span className="leading-snug">
              <span className="block text-[13px] font-semibold text-ink">
                <span className="mr-1.5 text-subtle">{i + 1}.</span>
                {s.t}
              </span>
              <span className="mt-0.5 block text-[12px] text-subtle">{s.d}</span>
            </span>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex justify-end">
        <button onClick={close} className="h-8 rounded-full bg-ink px-4 text-[12.5px] font-medium text-white transition hover:bg-ink-2">
          Got it
        </button>
      </div>
    </div>
  );
}
