"use client";

import { AnimatePresence, motion, useInView, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { ArrowRight, Check, CircleHelp, Clock3, FileWarning, MapPin, RotateCcw, ShieldCheck, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Tip } from "@/components/common/tip";
import { OlostepBadge } from "@/components/common/source-badges";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import { Mascot } from "@/components/crew/mascot";
import { AGENTS } from "@/lib/agents";
import type { AgentId } from "@/lib/types";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Heading                                                             */
/* ------------------------------------------------------------------ */

const WORDS = ["Resumes", "say", "a", "lot.", "Proof", "says", "more."];

function Word({ word, progress, range, accent }: { word: string; progress: MotionValue<number>; range: [number, number]; accent: boolean }) {
  const opacity = useTransform(progress, range, [0.2, 1]);
  return (
    <motion.span
      style={{ opacity }}
      className={cn("inline-block", accent && "bg-gradient-to-r from-[#8e8fff] via-[#a78bfa] to-[#d08bff] bg-clip-text text-transparent")}
    >
      {word}&nbsp;
    </motion.span>
  );
}

/* ------------------------------------------------------------------ */
/* Resume vs proof: Proof scans the claims one by one                  */
/* ------------------------------------------------------------------ */

type Verdict = "verified" | "unclear" | "false";

const CLAIMS: { claim: string; verdict: Verdict; evidence: string }[] = [
  { claim: "Shipped a RAG assistant", verdict: "verified", evidence: "Public repo shows a retriever, eval notebook and setup steps." },
  { claim: "1M queries a month in production", verdict: "unclear", evidence: "No public traffic figure found. Ask in the interview." },
  { claim: "Advanced Excel", verdict: "verified", evidence: "Portfolio uses pivot tables and XLOOKUP." },
  { claim: "CA Inter cleared", verdict: "false", evidence: "No matching public record found." },
];

const VERDICT = {
  verified: { label: "Verified", icon: Check, cls: "border-ok/40 bg-ok/10 text-[#0d7a4d]" },
  unclear: { label: "Unclear", icon: CircleHelp, cls: "border-warn/45 bg-warn/12 text-[#946000]" },
  false: { label: "False", icon: X, cls: "border-bad/40 bg-bad/10 text-[#c2362c]" },
} as const;

const ROW_H = 92;

function Stamp({ verdict }: { verdict: Verdict }) {
  const v = VERDICT[verdict];
  return (
    <motion.span
      initial={{ opacity: 0, scale: 1.8, rotate: -10 }}
      animate={{ opacity: 1, scale: 1, rotate: -3 }}
      transition={{ type: "spring", stiffness: 420, damping: 22 }}
      className={cn("inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border-2 px-2 text-[11px] font-bold uppercase tracking-[0.08em]", v.cls)}
    >
      <v.icon className="size-3.5" strokeWidth={3} />
      {v.label}
    </motion.span>
  );
}

function ResumeProof() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-120px" });
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);
  const [run, setRun] = useState(0);
  const total = CLAIMS.length;

  useEffect(() => {
    if (!inView || reduced) return;
    const timers = CLAIMS.map((_, i) => window.setTimeout(() => setStep(i + 1), 1100 + i * 1500));
    return () => timers.forEach(window.clearTimeout);
  }, [inView, reduced, run]);

  const shown = reduced ? total : step;
  const scanning = inView && !reduced && shown < total;
  const beamTop = Math.min(shown, total - 1) * ROW_H + ROW_H / 2;
  const falseCount = CLAIMS.slice(0, shown).filter((c) => c.verdict === "false").length;
  const unclearCount = CLAIMS.slice(0, shown).filter((c) => c.verdict === "unclear").length;

  return (
    <div ref={ref} className="relative">
      <div className="pointer-events-none absolute -inset-8 rounded-[48px] bg-[radial-gradient(closest-side,rgba(124,92,240,0.10),transparent)] blur-2xl" />
      <div className="relative overflow-hidden rounded-[28px] border border-line bg-white text-ink shadow-float">
        <div className="flex items-center justify-between border-b border-line bg-cream px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-full bg-ink text-[11px] font-semibold text-white">CA</span>
            <div className="leading-tight">
              <p className="text-[13.5px] font-semibold">Candidate A</p>
              <p className="text-[11.5px] text-subtle">AI Engineer, Bengaluru</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="whitespace-nowrap rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-semibold text-brand">Sample resume</span>
            <Tip label="Replay the check" side="bottom">
              <button
                type="button"
                aria-label="Replay the check"
                onClick={() => {
                  setStep(0);
                  setRun((r) => r + 1);
                }}
                className="grid size-8 place-items-center rounded-lg border border-line bg-white text-subtle transition hover:text-ink"
              >
                <RotateCcw className="size-3.5" />
              </button>
            </Tip>
          </div>
        </div>

        <div className="relative">
          {CLAIMS.map((c, i) => {
            const done = shown > i;
            const active = scanning && shown === i;
            return (
              <div key={c.claim} className={cn("relative flex flex-col justify-center border-b border-line/80 px-5 transition-colors duration-300 last:border-b-0", active && "bg-brand-soft/70")} style={{ height: ROW_H }}>
                <div className="flex items-center justify-between gap-3">
                  <p className="flex min-w-0 items-center gap-2 text-[14.5px] font-medium">
                    <span className="font-mono text-[11px] text-subtle">0{i + 1}</span>
                    <span className={cn("truncate transition", done && c.verdict === "false" && "text-subtle line-through decoration-bad/60")}>{c.claim}</span>
                  </p>
                  <div className="h-7 min-w-[86px] text-right">{done && <Stamp verdict={c.verdict} />}</div>
                </div>
                <div className="mt-2 flex min-h-[38px] flex-col gap-1.5">
                  <AnimatePresence>
                    {done && (
                      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18, duration: 0.35 }} className="flex flex-col gap-1.5">
                        <p className="line-clamp-1 text-[12.5px] leading-snug text-ink-2">{c.evidence}</p>
                        <OlostepBadge className="h-5 w-fit px-2 text-[10.5px]" />
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {!done && <p className="text-[12.5px] text-subtle/70">{active ? "Proof is checking this claim" : "Waiting to be checked"}</p>}
                </div>
              </div>
            );
          })}

          {/* scan beam with Proof's lens */}
          <motion.div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 z-10"
            initial={false}
            animate={{ top: beamTop, opacity: scanning ? 1 : 0 }}
            transition={{ top: { duration: 0.9, ease: [0.22, 1, 0.36, 1] }, opacity: { duration: 0.3 } }}
          >
            <div className="h-px w-full bg-gradient-to-r from-transparent via-[#6366f1] to-transparent shadow-[0_0_18px_4px_rgba(99,102,241,0.55)]" />
            <span className="absolute right-4 top-0 -translate-y-1/2 rounded-full bg-white p-0.5 shadow-float ring-2 ring-proof">
              <AgentAvatar agent="proof" size="md" />
            </span>
          </motion.div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-cream px-5 py-3.5">
          {shown >= total ? (
            <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-2 text-[13px] text-ink-2">
              <ShieldCheck className="size-4 text-brand" />
              <span>
                <b className="font-semibold text-ink">{falseCount} false</b>, {unclearCount} unclear. You make the call.
              </span>
            </motion.p>
          ) : (
            <p className="text-[13px] text-subtle">
              {shown === 0 && !inView ? "Scroll to watch Proof check each claim" : `Checked ${shown} of ${total} claims`}
            </p>
          )}
          <span className="text-[11.5px] text-subtle">Sample data</span>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Three problems, three fixes                                         */
/* ------------------------------------------------------------------ */

const STORIES: { agent: AgentId; icon: typeof FileWarning; title: string; problem: string; fix: string; visual: "claims" | "plan" | "blind" }[] = [
  {
    agent: "proof",
    icon: FileWarning,
    title: "Claims nobody checks",
    problem: "A resume says “Expert in PyTorch and RAG”. Nothing on the page shows it is true.",
    fix: "Proof checks each claim against public work and marks it Verified, Unclear or False, with a source.",
    visual: "claims",
  },
  {
    agent: "captain",
    icon: Clock3,
    title: "No time, no HR team",
    problem: "One owner does sales, billing and stock. 100 resumes land in the inbox and there is no time to read them.",
    fix: "Captain plans the hire and the crew shortlists. You only approve the big steps.",
    visual: "plan",
  },
  {
    agent: "rise",
    icon: MapPin,
    title: "Talent that gets missed",
    problem: "A skilled B.Com student from a small town is filtered out by college name and keywords.",
    fix: "Scores are blind to name and college. Rise shows students their real match and how to close gaps.",
    visual: "blind",
  },
];

const STORY_MS = 7000;

function StoryVisual({ kind }: { kind: "claims" | "plan" | "blind" }) {
  if (kind === "claims") {
    return (
      <ul className="space-y-2">
        {CLAIMS.slice(0, 3).map((c) => {
          const v = VERDICT[c.verdict];
          return (
            <li key={c.claim} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-3 py-2 text-[13px]">
              <span className="truncate text-ink">{c.claim}</span>
              <span className={cn("inline-flex h-6 shrink-0 items-center gap-1 rounded-md border px-2 text-[10.5px] font-bold uppercase tracking-wide", v.cls)}>
                <v.icon className="size-3" strokeWidth={3} /> {v.label}
              </span>
            </li>
          );
        })}
      </ul>
    );
  }
  if (kind === "plan") {
    return (
      <div className="space-y-2">
        <ol className="space-y-1.5 text-[13px] text-ink-2">
          {["Scout builds the checklist", "Scout finds candidates", "Proof verifies the top 5"].map((s) => (
            <li key={s} className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2">
              <Check className="size-3.5 text-ok" strokeWidth={3} /> {s}
            </li>
          ))}
        </ol>
        <div className="flex items-center gap-2 rounded-xl border border-captain/20 bg-white px-3 py-2">
          <span className="text-[12.5px] font-medium text-ink">Send work test to 5?</span>
          <span className="ml-auto rounded-full bg-ink px-3 py-1 text-[11px] font-medium text-white">Approve</span>
          <span className="rounded-full border border-line px-2.5 py-1 text-[11px] font-medium text-ink-2">Edit</span>
        </div>
      </div>
    );
  }
  return (
    <ul className="space-y-2">
      {[
        { n: "Candidate B", s: 88 },
        { n: "Candidate C", s: 81 },
      ].map((c) => (
        <li key={c.n} className="flex items-center gap-3 rounded-xl border border-line bg-white px-3 py-2.5">
          <span className="grid size-8 place-items-center rounded-full bg-cream-2 text-[12px] font-semibold text-subtle">?</span>
          <span className="min-w-0 flex-1 leading-tight">
            <span className="block text-[13px] font-medium text-ink">{c.n}</span>
            <span className="block text-[11.5px] text-subtle">Name and college hidden</span>
          </span>
          <span className="rounded-full bg-rise-soft px-2.5 py-1 text-[12px] font-semibold tabular-nums text-[#0e7a53]">{c.s}</span>
        </li>
      ))}
    </ul>
  );
}

function Stories() {
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const [paused, setPaused] = useState(false);
  const cycling = auto && !reduced && !paused;

  useEffect(() => {
    if (!cycling) return;
    const t = window.setTimeout(() => setActive((a) => (a + 1) % STORIES.length), STORY_MS);
    return () => window.clearTimeout(t);
  }, [active, cycling]);

  const s = STORIES[active];
  const a = AGENTS[s.agent];

  return (
    <div className="mt-24" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="max-w-2xl">
        <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-brand">Three problems, three fixes</p>
        <h3 className="mt-3 text-balance text-[28px] font-semibold leading-[1.1] tracking-[-0.04em] text-ink sm:text-[38px]">Where hiring breaks, and who fixes it.</h3>
      </div>

      <div className="mt-10 grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
        <div role="tablist" aria-label="Problems" className="flex flex-col gap-3">
          {STORIES.map((st, i) => {
            const on = i === active;
            return (
              <button
                key={st.title}
                role="tab"
                aria-selected={on}
                onClick={() => {
                  setActive(i);
                  setAuto(false);
                }}
                className={cn(
                  "relative overflow-hidden rounded-2xl border p-4 text-left transition",
                  on ? "border-line bg-cream shadow-soft" : "border-line bg-white hover:bg-cream/70",
                )}
              >
                <div className="flex items-center gap-3">
                  <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl transition", on ? "bg-white shadow-ring" : "bg-cream text-subtle")}>
                    <st.icon className="size-5" style={on ? { color: AGENTS[st.agent].hex } : undefined} />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-mono text-[11px] text-subtle">0{i + 1}</span>
                    <span className="block text-[16px] font-semibold tracking-tight text-ink">{st.title}</span>
                  </span>
                </div>
                {on && cycling && (
                  <motion.span key={active} className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-gradient-to-r from-[#8e8fff] to-[#d08bff]" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: STORY_MS / 1000, ease: "linear" }} />
                )}
              </button>
            );
          })}
        </div>

        <div className="relative overflow-hidden rounded-[28px] border border-line bg-cream p-5 sm:p-7 lg:min-h-[470px]">
          <AnimatePresence mode="wait">
            <motion.div key={s.title} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-bad">The problem</p>
              <p className="mt-2 max-w-xl text-[19px] leading-snug tracking-[-0.02em] text-ink sm:text-[22px]">{s.problem}</p>

              <div className="my-6 flex items-center gap-3 text-subtle">
                <span className="h-px flex-1 bg-line" />
                <ArrowRight className="size-4 rotate-90 sm:rotate-0" />
                <span className="h-px flex-1 bg-line" />
              </div>

              <div className={cn("grid gap-5 rounded-3xl p-5 text-ink sm:grid-cols-[150px_1fr] sm:items-center", a.soft)}>
                <div className="relative mx-auto flex h-[130px] w-[130px] items-end justify-center sm:mx-0">
                  <Mascot agent={s.agent} mood="happy" size={130} shadow={false} />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: a.hex }}>
                    How RiseCrew fixes it · {a.name}
                  </p>
                  <p className="mt-1.5 text-[14.5px] leading-snug text-ink-2">{s.fix}</p>
                  <div className="mt-4">
                    <StoryVisual kind={s.visual} />
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Resume hiring vs With RiseCrew                                      */
/* ------------------------------------------------------------------ */

const COMPARE = [
  { k: "Claims", a: "Taken on trust", b: "Checked against real evidence" },
  { k: "Shortlist", a: "100 resumes read by hand", b: "A ranked list, with reasons" },
  { k: "Fairness", a: "College name and keywords", b: "Blind fair score" },
  { k: "Decisions", a: "Gut feel", b: "You approve each big step" },
];

function Compare() {
  const [mode, setMode] = useState<"old" | "new">("new");
  return (
    <div className="mt-24">
      <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-end">
        <div className="max-w-xl">
          <p className="text-[12px] font-semibold uppercase tracking-[0.16em] text-brand">Side by side</p>
          <h3 className="mt-3 text-balance text-[28px] font-semibold leading-[1.1] tracking-[-0.04em] text-ink sm:text-[38px]">Same hire. A very different process.</h3>
        </div>
        <div role="tablist" aria-label="Compare" className="relative inline-flex rounded-full border border-line bg-cream p-1">
          {([
            { id: "old", label: "Resume hiring" },
            { id: "new", label: "With RiseCrew" },
          ] as const).map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={mode === t.id}
              onClick={() => setMode(t.id)}
              className={cn("relative z-10 h-9 rounded-full px-4 text-[13px] font-medium transition-colors", mode === t.id ? "text-ink" : "text-subtle hover:text-ink")}
            >
              {mode === t.id && <motion.span layoutId="cmp-pill" className="absolute inset-0 -z-10 rounded-full bg-white shadow-soft" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid overflow-hidden rounded-[28px] border border-line md:grid-cols-2">
        {([
          { id: "old", title: "Resume hiring", tone: "bad" },
          { id: "new", title: "With RiseCrew", tone: "ok" },
        ] as const).map((col) => {
          const on = mode === col.id;
          return (
            <motion.div
              key={col.id}
              animate={{ opacity: on ? 1 : 0.6 }}
              transition={{ duration: 0.3 }}
              className={cn(
                "relative p-6 sm:p-8",
                col.id === "old" ? "bg-cream md:border-r md:border-line" : "bg-gradient-to-br from-brand-soft/70 via-white to-scout-soft/40",
                !on && "max-md:hidden",
              )}
            >
              <p className={cn("flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em]", col.id === "old" ? "text-subtle" : "text-brand")}>
                <span className={cn("size-1.5 rounded-full", col.id === "old" ? "bg-bad" : "bg-ok")} />
                {col.title}
              </p>
              <ul className="mt-5 space-y-3">
                {COMPARE.map((r, i) => (
                  <motion.li
                    key={`${col.id}-${r.k}-${on}`}
                    initial={on ? { opacity: 0, x: col.id === "old" ? -12 : 12 } : false}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: on ? i * 0.07 : 0, duration: 0.35 }}
                    className="flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3.5"
                  >
                    <span className={cn("grid size-6 shrink-0 place-items-center rounded-full", col.id === "old" ? "bg-bad/15 text-bad" : "bg-ok/15 text-[#0d7a4d]")}>
                      {col.id === "old" ? <X className="size-3.5" strokeWidth={3} /> : <Check className="size-3.5" strokeWidth={3} />}
                    </span>
                    <span className="text-[14px] text-ink">
                      <span className="mr-2 text-subtle">{r.k}</span>
                      <b className="font-semibold text-ink">{col.id === "old" ? r.a : r.b}</b>
                    </span>
                  </motion.li>
                ))}
              </ul>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Section                                                             */
/* ------------------------------------------------------------------ */

export function Problem() {
  const ref = useRef<HTMLHeadingElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.92", "start 0.5"] });

  return (
    <section id="problem" className="relative py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="relative overflow-hidden rounded-[36px] border border-line bg-white px-5 py-12 shadow-float sm:px-10 sm:py-16">
          <div className="pointer-events-none absolute inset-0 bg-grid opacity-50 mask-fade-b" />
          <div className="relative">
        <div className="grid items-center gap-14 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-cream px-3 py-1 text-[12px] font-medium text-ink-2">
              <span className="size-1.5 rounded-full bg-bad" /> The problem
            </span>
            <h2 ref={ref} className="mt-6 text-balance text-[46px] font-semibold leading-[0.98] tracking-[-0.055em] text-ink sm:text-[72px]">
              {WORDS.map((w, i) => (
                <Word key={i} word={w} progress={scrollYProgress} range={[(i / WORDS.length) * 0.75, ((i + 1) / WORDS.length) * 0.75 + 0.25]} accent={w === "Proof"} />
              ))}
            </h2>
            <p className="mt-6 max-w-md text-pretty text-[17px] leading-relaxed text-subtle">
              Anyone can type &ldquo;expert in PyTorch&rdquo;. Busy teams have no time to check it, so good hires get missed.
            </p>
            <div className="mt-7 flex flex-wrap gap-2">
              {(
                [
                  { l: "Verified", c: "bg-ok" },
                  { l: "Unclear", c: "bg-warn" },
                  { l: "False", c: "bg-bad" },
                ] as const
              ).map((d) => (
                <span key={d.l} className="inline-flex h-8 items-center gap-2 rounded-full border border-line bg-cream px-3 text-[12.5px] font-medium text-ink-2">
                  <span className={cn("size-2 rounded-full", d.c)} /> {d.l}
                </span>
              ))}
              <span className="inline-flex h-8 items-center px-1 text-[12.5px] text-subtle">Every claim ends in one honest answer.</span>
            </div>
          </div>
          <ResumeProof />
        </div>

        <Stories />
        <Compare />
          </div>
        </div>
      </div>
    </section>
  );
}
