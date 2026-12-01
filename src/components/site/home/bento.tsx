"use client";

import { Check, CircleHelp, Minus, X } from "lucide-react";
import { motion } from "framer-motion";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import { MatchRing, MatchPill } from "@/components/common/match-ring";
import { PersonAvatar } from "@/components/common/person-avatar";
import { OlostepBadge, CrustdataBadge } from "@/components/common/source-badges";
import { Reveal, SectionTitle } from "@/components/common/reveal";
import { AgentPill } from "@/components/crew/agent-pill";

function Tile({ title, sub, children, className = "", delay = 0 }: { title: string; sub: string; children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <Reveal delay={delay} className={`group flex flex-col overflow-hidden rounded-[28px] border border-line bg-white shadow-soft transition hover:shadow-float ${className}`}>
      <div className="relative flex-1 overflow-hidden border-b border-line bg-cream/60 p-5">{children}</div>
      <div className="p-5">
        <h3 className="text-[16px] font-semibold tracking-tight text-ink">{title}</h3>
        <p className="mt-1 text-[13.5px] text-subtle">{sub}</p>
      </div>
    </Reveal>
  );
}

export function Bento() {
  return (
    <section className="py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <SectionTitle eyebrow="Inside the product" title="Everything a hiring team does, on one calm screen." sub="A quick look at the app. Try every screen in the live demo." />
        <div className="mt-14 grid gap-4 md:grid-cols-6">
          <Tile className="md:col-span-4" title="Hiring workspace" sub="Chat with the crew on the left. See their work and approve it on the right.">
            <div className="grid h-full gap-3 sm:grid-cols-[1fr_1.1fr]">
              <div className="space-y-2.5">
                {[
                  { a: "captain" as const, t: "Plan ready. 5 steps. I will ask before sending anything." },
                  { a: "scout" as const, t: "Found 24 people. 8 match the must have skills." },
                ].map((m) => (
                  <div key={m.t} className="flex gap-2">
                    <AgentAvatar agent={m.a} size="sm" />
                    <p className="rounded-2xl rounded-tl-md border border-line bg-white px-3 py-2 text-[12.5px] leading-snug text-ink-2 shadow-soft">{m.t}</p>
                  </div>
                ))}
                <div className="flex items-center gap-2">
                  <AgentAvatar agent="proof" size="sm" />
                  <AgentPill agent="proof">Checking claims</AgentPill>
                </div>
              </div>
              <div className="rounded-2xl border border-line bg-white p-3 shadow-soft">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">Candidates</p>
                {[
                  { n: "Ananya R.", i: "AR", h: 262, m: 94 },
                  { n: "Imran S.", i: "IS", h: 120, m: 89 },
                  { n: "Rohan P.", i: "RP", h: 24, m: 87 },
                  { n: "Aisha K.", i: "AK", h: 160, m: 84 },
                ].map((c, i) => (
                  <motion.div
                    key={c.n}
                    initial={{ opacity: 0, x: 12 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.2 + i * 0.1 }}
                    className="flex items-center justify-between border-t border-line py-2 first:border-0"
                  >
                    <span className="flex items-center gap-2 text-[12.5px] font-medium text-ink">
                      <PersonAvatar initials={c.i} hue={c.h} size={24} /> {c.n}
                    </span>
                    <MatchPill value={c.m} />
                  </motion.div>
                ))}
              </div>
            </div>
          </Tile>

          <Tile className="md:col-span-2" title="Work test grading" sub="Proof grades the real work, with reasons." delay={0.08}>
            <div className="flex h-full flex-col items-center justify-center gap-3">
              <MatchRing value={86} size={132} stroke={11} />
              <div className="flex gap-1.5 text-[11px]">
                <span className="rounded-full bg-ok/10 px-2 py-0.5 font-medium text-ok">4 checks passed</span>
                <span className="rounded-full bg-warn/10 px-2 py-0.5 font-medium text-[#a86a00]">1 warning</span>
              </div>
            </div>
          </Tile>

          <Tile className="md:col-span-3" title="Claim check" sub="Every resume claim gets evidence and a clear status." delay={0.04}>
            <div className="space-y-2">
              {[
                { c: "Shipped a RAG assistant", s: "verified" },
                { c: "Handled 40+ clients", s: "unclear" },
                { c: "Cleared CA Intermediate", s: "false" },
              ].map((r) => (
                <div key={r.c} className="flex items-center justify-between rounded-xl border border-line bg-white px-3 py-2.5 text-[13px] shadow-soft">
                  <span className="text-ink-2">{r.c}</span>
                  {r.s === "verified" && <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-ok"><Check className="size-3.5" />Verified</span>}
                  {r.s === "unclear" && <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#a86a00]"><CircleHelp className="size-3.5" />Unclear</span>}
                  {r.s === "false" && <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-bad"><X className="size-3.5" />False</span>}
                </div>
              ))}
              <div className="flex gap-2 pt-1">
                <OlostepBadge />
                <CrustdataBadge />
              </div>
            </div>
          </Tile>

          <Tile className="md:col-span-3" title="Hiring Board" sub="Drag candidates from Sourced to Offer. Offers need your OK." delay={0.1}>
            <div className="grid grid-cols-4 gap-2">
              {[
                { t: "Sourced", n: 2 },
                { t: "Work test", n: 2 },
                { t: "Verified", n: 2 },
                { t: "Offer", n: 1 },
              ].map((col, ci) => (
                <div key={col.t} className="rounded-xl bg-white/70 p-1.5 ring-1 ring-line">
                  <p className="px-1 pb-1.5 text-[10.5px] font-semibold text-subtle">{col.t}</p>
                  {Array.from({ length: col.n }).map((_, k) => (
                    <motion.div
                      key={k}
                      initial={{ opacity: 0, y: 8 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.15 + ci * 0.08 + k * 0.05 }}
                      className="mb-1.5 rounded-lg border border-line bg-white p-1.5 shadow-soft"
                    >
                      <div className="h-1.5 w-3/4 rounded-full bg-ink/10" />
                      <div className="mt-1.5 flex items-center justify-between">
                        <div className="h-1.5 w-1/3 rounded-full bg-ink/5" />
                        <span className="size-2 rounded-full" style={{ background: ["#7c5cf0", "#f0801f", "#16a36a", "#1f2a5c"][ci] }} />
                      </div>
                    </motion.div>
                  ))}
                </div>
              ))}
            </div>
            <div className="mt-2 flex items-center gap-2 text-[11.5px] text-subtle">
              <Minus className="size-3" /> Drag and drop, with a confirm step for offers
            </div>
          </Tile>
        </div>
      </div>
    </section>
  );
}
