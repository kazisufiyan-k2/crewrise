"use client";

import Link from "next/link";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { ArrowRight, Columns3, PlayCircle, Scale, ShieldCheck, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Mascot } from "@/components/crew/mascot";
import { HiringDemoLink, StudentDemoButton } from "@/components/site/demo-links";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import { MiniApp } from "./mini-app";
import { AGENTS } from "@/lib/agents";
import type { AgentId, AgentMood } from "@/lib/types";

const ease = [0.22, 1, 0.36, 1] as const;

const CYCLE: AgentMood[] = ["idle", "thinking", "working", "happy"];

function useMoodCycle(offset: number) {
  const [i, setI] = useState(offset % CYCLE.length);
  useEffect(() => {
    const t = setInterval(() => setI((v) => (v + 1) % CYCLE.length), 2600);
    return () => clearInterval(t);
  }, []);
  return CYCLE[i];
}

function HeroMascot({ agent, offset, size, delay }: { agent: AgentId; offset: number; size: number; delay: number }) {
  const cycled = useMoodCycle(offset);
  const [hover, setHover] = useState(false);
  const a = AGENTS[agent];
  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.9, delay, ease }}
      className="flex flex-col items-center"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
    >
      <Mascot agent={agent} mood={hover ? "happy" : cycled} size={size} priority />
      <div className="mt-2 text-center">
        <p className="text-[14px] font-semibold tracking-tight text-ink">{a.name}</p>
        <p className="text-[11.5px] text-subtle">{a.role}</p>
      </div>
    </motion.div>
  );
}

function FloatCard({
  agent,
  status,
  title,
  children,
  className,
  delay,
  depth,
  mx,
  my,
}: {
  agent: AgentId;
  status: string;
  title: string;
  children: React.ReactNode;
  className: string;
  delay: number;
  depth: number;
  mx: ReturnType<typeof useSpring>;
  my: ReturnType<typeof useSpring>;
}) {
  const x = useTransform(mx, (v) => v * depth);
  const y = useTransform(my, (v) => v * depth);
  const a = AGENTS[agent];
  return (
    <motion.div style={{ x, y }} className={`absolute z-20 w-[232px] ${className}`}>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: [0, -4, 0] }}
        transition={{
          opacity: { duration: 0.6, delay },
          y: { duration: 6, repeat: Infinity, ease: "easeInOut", delay: delay + 0.6 },
        }}
        className="h-[116px] rounded-2xl border border-line bg-white p-3.5 text-left shadow-[0_1px_2px_rgba(22,21,29,0.04),0_14px_28px_-16px_rgba(22,21,29,0.25)]"
      >
        <div className="flex items-center gap-2">
          <AgentAvatar agent={agent} size="xs" />
          <span className="text-[11.5px] font-semibold text-ink-2">{a.name}</span>
          <span className="ml-auto text-[11px] font-medium" style={{ color: a.hex }}>
            {status}
          </span>
        </div>
        <p className="mt-2.5 text-[13.5px] font-semibold leading-tight tracking-tight text-ink">{title}</p>
        <div className="mt-1.5 text-[12px] leading-snug text-subtle">{children}</div>
      </motion.div>
    </motion.div>
  );
}

export function Hero() {
  const mxRaw = useMotionValue(0);
  const myRaw = useMotionValue(0);
  const mx = useSpring(mxRaw, { stiffness: 60, damping: 18 });
  const my = useSpring(myRaw, { stiffness: 60, damping: 18 });

  return (
    <section className="relative overflow-hidden pb-20 pt-10 sm:pt-16">
      <div className="pointer-events-none absolute inset-0 bg-grid mask-fade-b opacity-60" />
      <div className="pointer-events-none absolute -top-36 left-[8%] h-[420px] w-[420px] rounded-full bg-[radial-gradient(closest-side,rgba(240,128,31,0.16),transparent)] blur-2xl" />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[560px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(124,92,240,0.14),transparent)] blur-2xl" />
      <div className="pointer-events-none absolute -top-32 right-[6%] h-[400px] w-[400px] rounded-full bg-[radial-gradient(closest-side,rgba(34,176,125,0.15),transparent)] blur-2xl" />

      <div className="relative mx-auto max-w-6xl px-5 text-center sm:px-8">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease }}>
          <Link
            href="/how-it-works"
            className="group inline-flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-3 text-[12.5px] font-medium text-ink-2 shadow-soft transition hover:border-ink/15"
          >
            <span className="rounded-full bg-ink px-2 py-0.5 text-[11px] font-semibold text-white">Proof</span>
            Checks portfolios with Olostep
            <ArrowRight className="size-3.5 text-subtle transition group-hover:translate-x-0.5" />
          </Link>
        </motion.div>

        <h1 className="mx-auto mt-7 max-w-5xl text-[40px] font-semibold leading-[0.98] tracking-[-0.055em] text-ink sm:text-[72px] lg:text-[88px]">
          <motion.span initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.05, ease }} className="inline-flex flex-wrap items-center justify-center gap-x-4">
            Hire by
            <span className="relative inline-flex h-[0.78em] items-center rounded-full border border-line bg-white px-2 align-middle shadow-soft sm:px-3">
              <span className="flex -space-x-2.5 sm:-space-x-3">
                {(["scout", "proof", "rise"] as AgentId[]).map((a, i) => (
                  <motion.span key={a} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.5 + i * 0.12, type: "spring", stiffness: 300, damping: 18 }}>
                    <AgentAvatar agent={a} size="lg" className="ring-2! ring-white! max-sm:size-8!" />
                  </motion.span>
                ))}
              </span>
            </span>
            proof,
          </motion.span>
          <br />
          <motion.span initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.15, ease }} className="inline-flex flex-wrap items-center justify-center gap-x-4">
            not by
            <span className="relative font-serif text-[1.08em] font-normal italic tracking-[-0.02em] text-subtle">
              resume.
              <svg viewBox="0 0 300 40" className="absolute left-0 top-[52%] h-[0.35em] w-full overflow-visible" preserveAspectRatio="none" aria-hidden>
                <motion.path
                  d="M4 22 C 70 10, 150 30, 296 14"
                  fill="none"
                  stroke="#f0801f"
                  strokeWidth="5"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.9, delay: 1.0, ease: "easeInOut" }}
                />
              </svg>
            </span>
          </motion.span>
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3, ease }}
          className="mx-auto mt-7 max-w-xl text-pretty text-[17px] leading-relaxed text-subtle sm:text-[18px]"
        >
          A crew of four AI agents finds, tests and verifies candidates for your small business. You approve every step.
        </motion.p>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 }} className="mt-3 text-[14px] font-medium text-ink">
          Hiring teams find proof. Students show it.
        </motion.p>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.4, ease }} className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <HiringDemoLink className="group inline-flex h-12 items-center gap-2 rounded-full bg-ink pl-6 pr-2 text-[15px] font-medium text-white shadow-[0_10px_24px_-10px_rgba(22,21,29,0.7)] transition hover:bg-ink-2">
            Hiring team demo
            <span className="grid size-8 place-items-center rounded-full bg-white/12 transition group-hover:translate-x-0.5">
              <ArrowRight className="size-4" />
            </span>
          </HiringDemoLink>
          <StudentDemoButton className="inline-flex h-12 items-center gap-2 rounded-full border border-line bg-white px-5 text-[15px] font-medium text-ink shadow-soft transition hover:border-ink/20">
            Student demo
          </StudentDemoButton>
          <Link href="/how-it-works" className="inline-flex h-12 items-center gap-2 rounded-full border border-line bg-white px-5 text-[15px] font-medium text-ink shadow-soft transition hover:border-ink/20">
            <PlayCircle className="size-4" />
            See how it works
          </Link>
        </motion.div>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }} className="mt-4 text-[12.5px] text-subtle">
          No sign up needed. The labelled demo can hire an AI engineer, a designer, a marketer, or an accountant.
        </motion.p>
      </div>

      {/* Stage */}
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, delay: 0.35, ease }}
        className="relative mx-auto mt-14 max-w-[1280px] px-3 sm:px-8"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          mxRaw.set(((e.clientX - r.left) / r.width - 0.5) * 30);
          myRaw.set(((e.clientY - r.top) / r.height - 0.5) * 20);
        }}
        onMouseLeave={() => {
          mxRaw.set(0);
          myRaw.set(0);
        }}
      >
        <div className="relative overflow-hidden rounded-[32px] border border-line bg-gradient-to-b from-white to-cream-2/70 shadow-float">
          <div className="absolute inset-0 bg-dots opacity-50" />
          <div className="relative h-[330px] sm:h-[560px]">
            <MiniApp className="absolute left-1/2 top-6 w-[92%] -translate-x-1/2 sm:top-8 sm:w-[min(690px,56%)]" />
            <div className="absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-[#F3EDE2] via-[#F3EDE2]/90 to-transparent" />

            <div className="absolute inset-x-0 bottom-0 flex justify-center pb-5 sm:pb-8">
              <div className="flex origin-bottom scale-[0.5] items-end gap-3 sm:scale-100 md:gap-5">
                <HeroMascot agent="scout" offset={0} size={130} delay={0.5} />
                <HeroMascot agent="proof" offset={1} size={130} delay={0.62} />
                <div className="-translate-y-4">
                  <HeroMascot agent="captain" offset={2} size={150} delay={0.74} />
                </div>
                <HeroMascot agent="rise" offset={3} size={130} delay={0.86} />
              </div>
            </div>

            <FloatCard className="left-6 top-10 hidden lg:block" agent="scout" status="Found" title="24 candidates" delay={1.0} depth={-0.8} mx={mx} my={my}>
              Matched the checklist, from Crustdata.
            </FloatCard>
            <FloatCard className="left-6 top-[196px] hidden lg:block" agent="proof" status="Verified" title="1 claim checked" delay={1.15} depth={0.8} mx={mx} my={my}>
              &ldquo;Shipped a RAG assistant&rdquo; checked with Olostep.
            </FloatCard>
            <FloatCard className="right-6 top-10 hidden lg:block" agent="proof" status="Graded" title="Work test: 86% match" delay={1.3} depth={0.8} mx={mx} my={my}>
              Retrieval quality and a cited failure case.
            </FloatCard>
            <FloatCard className="right-6 top-[196px] hidden lg:block" agent="captain" status="Needs you" title="Send work test to 5?" delay={1.45} depth={-0.8} mx={mx} my={my}>
              <span className="mt-1.5 flex gap-1.5">
                <span className="rounded-full bg-ink px-3 py-1 text-[11px] font-medium text-white">Approve</span>
                <span className="rounded-full border border-line px-3 py-1 text-[11px] font-medium text-ink-2">Edit</span>
              </span>
            </FloatCard>
          </div>
        </div>
      </motion.div>

      {/* product facts, not fake metrics */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, ease }}
        className="mx-auto mt-6 max-w-[1100px] px-3 sm:px-8"
      >
        <div className="grid grid-cols-2 overflow-hidden rounded-3xl border border-line bg-white shadow-soft md:grid-cols-4 [&>*:nth-child(-n+2)]:max-md:border-b [&>*:nth-child(odd)]:max-md:border-r md:[&>*+*]:border-l">
          {[
            { icon: Users, k: "4 agents", v: "Scout, Proof, Rise, Captain" },
            { icon: Columns3, k: "5 hiring stages", v: "Sourced to offer" },
            { icon: ShieldCheck, k: "You approve", v: "every big step" },
            { icon: Scale, k: "A reason", v: "for every score" },
          ].map((s) => (
            <div key={s.k} className="flex items-center gap-3.5 border-line px-5 py-5 sm:px-6">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand">
                <s.icon className="size-5" />
              </span>
              <div className="min-w-0 text-left leading-tight">
                <p className="text-[17px] font-semibold tracking-[-0.03em] text-ink">{s.k}</p>
                <p className="mt-1 text-[12.5px] text-subtle">{s.v}</p>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
