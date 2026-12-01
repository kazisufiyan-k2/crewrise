"use client";

import { motion } from "framer-motion";
import { EyeOff, Gauge, History, HelpCircle, ShieldCheck, LifeBuoy } from "lucide-react";
import { Reveal } from "@/components/common/reveal";
import { AgentAvatar } from "@/components/crew/agent-avatar";

const ITEMS = [
  { icon: ShieldCheck, title: "You approve every big step", text: "Sending tests, moving to interview and making offers all wait for your OK." },
  { icon: HelpCircle, title: "A Why? on every decision", text: "Each score and flag opens a short list of reasons you can check." },
  { icon: EyeOff, title: "Blind fair score", text: "Proof hides name, photo, gender and college before scoring the work." },
  { icon: Gauge, title: "Limits on actions", text: "Daily caps on tests and messages, so the crew never runs away." },
  { icon: LifeBuoy, title: "Safe fallbacks", text: "If a source fails or a claim is unclear, the crew says so and asks you." },
  { icon: History, title: "Full activity log", text: "Every tool call and decision is logged with time, agent and source." },
];

export function Safety() {
  return (
    <section className="border-y border-line bg-white py-24 sm:py-32" id="safety">
      <div className="relative mx-auto max-w-6xl px-5 sm:px-8">
        <div className="pointer-events-none absolute -left-24 top-10 size-[420px] rounded-full bg-[radial-gradient(closest-side,rgba(67,56,202,0.08),transparent)]" />
        <div className="relative grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <div>
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full border border-brand/15 bg-brand-soft px-3 py-1 text-[12px] font-medium text-brand">
                <ShieldCheck className="size-3.5" /> Safety and human approval
              </span>
              <h2 className="mt-4 text-balance text-ink text-[34px] font-semibold leading-[1.05] tracking-[-0.045em] sm:text-[48px]">
                AI does the work. <span className="font-serif font-normal italic text-brand">You</span> stay in charge.
              </h2>
              <p className="mt-4 max-w-md text-[16px] leading-relaxed text-subtle">
                Hiring decides someone&apos;s job. So the crew explains itself, works inside limits and stops to ask you.
              </p>
            </Reveal>
            <Reveal delay={0.15} className="mt-10 max-w-md rounded-3xl border border-captain/15 bg-captain-soft/60 p-5 text-ink shadow-soft">
              <div className="flex items-center gap-3">
                <AgentAvatar agent="captain" size="lg"  />
                <div>
                  <p className="text-[14px] font-semibold">Owner approval needed</p>
                  <p className="text-[12.5px] text-subtle">Captain · Manager Agent</p>
                </div>
              </div>
              <p className="mt-4 rounded-2xl bg-white px-4 py-3 text-[13.5px] leading-relaxed text-ink-2">
                Send the work test to the shortlisted candidates? It takes them about 2 hours. You can edit the list first.
              </p>
              <div className="mt-4 flex gap-2">
                <motion.span whileHover={{ scale: 1.04 }} className="rounded-full bg-ink px-4 py-2 text-[13px] font-medium text-white">
                  Approve
                </motion.span>
                <span className="rounded-full border border-line bg-white px-4 py-2 text-[13px] font-medium">Edit list</span>
                <span className="rounded-full border border-line bg-white px-4 py-2 text-[13px] font-medium text-bad">Reject</span>
              </div>
            </Reveal>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {ITEMS.map((it, i) => (
              <Reveal key={it.title} delay={i * 0.06} className="rounded-3xl border border-line bg-cream p-5 transition hover:-translate-y-0.5 hover:bg-white hover:shadow-soft">
                <span className="grid size-9 place-items-center rounded-xl bg-white text-brand shadow-ring">
                  <it.icon className="size-4.5" />
                </span>
                <h3 className="mt-4 text-[15px] font-semibold">{it.title}</h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-subtle">{it.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
