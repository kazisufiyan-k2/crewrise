"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";
import { Mascot } from "@/components/crew/mascot";
import { AgentPill } from "@/components/crew/agent-pill";
import { SectionTitle } from "@/components/common/reveal";
import { AGENTS, CREW } from "@/lib/agents";
import type { AgentId, AgentMood } from "@/lib/types";
import { cn } from "@/lib/utils";

const pill: Record<AgentId, string> = { captain: "Planning", scout: "Searching", proof: "Checking claims", rise: "Ready" };
const restMood: Record<AgentId, AgentMood> = { captain: "idle", scout: "working", proof: "thinking", rise: "idle" };

function CrewCard({ id, i }: { id: AgentId; i: number }) {
  const a = AGENTS[id];
  const [hover, setHover] = useState(false);
  return (
    <motion.article
      id={id}
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      className="group relative flex flex-col overflow-hidden rounded-[28px] border border-line bg-white shadow-soft transition-shadow duration-300 hover:shadow-float"
    >
      <div className={cn("relative flex h-52 items-end justify-center overflow-hidden", a.soft)}>
        <div className="absolute inset-0 bg-dots opacity-40" />
        <AgentPill agent={id} className="absolute left-4 top-4">
          {pill[id]}
        </AgentPill>
        <Mascot agent={id} mood={hover ? "happy" : restMood[id]} size={150} className="relative -mb-1" />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="text-[20px] font-semibold tracking-[-0.03em] text-ink">{a.name}</h3>
          <span className={cn("text-[12px] font-semibold", a.text)}>{a.role}</span>
        </div>
        <p className="mt-2 text-[13.5px] leading-relaxed text-subtle">{a.short}</p>
        <ul className="mt-4 space-y-2">
          {a.does.map((d) => (
            <li key={d} className="flex gap-2 text-[13px] text-ink-2">
              <Check className={cn("mt-0.5 size-3.5 shrink-0", a.text)} strokeWidth={3} />
              {d}
            </li>
          ))}
        </ul>
        <div className="mt-auto flex flex-wrap gap-1.5 pt-5">
          {a.tools.map((t) => (
            <span key={t} className="rounded-full border border-line bg-cream px-2 py-0.5 text-[11px] font-medium text-ink-2">
              {t}
            </span>
          ))}
        </div>
      </div>
    </motion.article>
  );
}

export function Crew() {
  return (
    <section className="relative py-24 sm:py-32" id="crew">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionTitle
          eyebrow={<>Meet the crew</>}
          title={
            <>
              Four agents. <span className="font-serif font-normal italic text-subtle">One</span> hiring team.
            </>
          }
          sub="Each agent has one clear job and shows its work. Hover a card to see them cheer."
        />
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CREW.map((id, i) => (
            <CrewCard key={id} id={id} i={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
