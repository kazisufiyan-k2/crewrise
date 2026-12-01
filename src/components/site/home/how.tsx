"use client";

import { motion, useScroll, useSpring } from "framer-motion";
import { useRef } from "react";
import { ClipboardList, Search, FileCheck2, ScanSearch, ShieldCheck, Handshake } from "lucide-react";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import { SectionTitle } from "@/components/common/reveal";
import type { AgentId } from "@/lib/types";

export const STEPS: { icon: typeof ClipboardList; agent: AgentId | "owner"; title: string; text: string; out: string }[] = [
  { icon: ClipboardList, agent: "captain", title: "Tell us the requirement", text: "Type it like you would tell a friend. Captain turns it into a plan.", out: "Plan: 5 steps" },
  { icon: Search, agent: "scout", title: "Scout finds people", text: "A skills checklist, then candidates from resumes and Crustdata, ranked by match.", out: "24 found · 8 strong" },
  { icon: FileCheck2, agent: "scout", title: "Work test", text: "Your rough notes become a clear task with goal, steps, deliverable and time.", out: "2 hour work test" },
  { icon: ScanSearch, agent: "proof", title: "Proof verifies", text: "Checks portfolios with Olostep, flags false claims, grades the test blind.", out: "14 claims verified" },
  { icon: ShieldCheck, agent: "owner", title: "You approve", text: "Nothing moves forward without your OK. Every decision has a Why? button.", out: "Approve · Edit · Reject" },
  { icon: Handshake, agent: "owner", title: "Hire with confidence", text: "Interview the best 2 or 3 people with real proof in hand.", out: "Offer sent" },
];

export function HowItWorks() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.7", "end 0.6"] });
  const scaleY = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  return (
    <section className="relative border-y border-line bg-white py-24 sm:py-32">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="lg:sticky lg:top-32 lg:self-start">
          <SectionTitle
            align="left"
            eyebrow="How it works"
            title={
              <>
                From a one line request to a <span className="font-serif font-normal italic text-subtle">proven</span> hire.
              </>
            }
            sub="Six simple steps. The crew does the heavy work, you make the calls that matter."
          />
        </div>
        <div ref={ref} className="relative pl-12 sm:pl-16">
          <div className="absolute bottom-6 left-[19px] top-6 w-[2px] rounded-full bg-line sm:left-[27px]" />
          <motion.div style={{ scaleY }} className="absolute bottom-6 left-[19px] top-6 w-[2px] origin-top rounded-full bg-gradient-to-b from-scout via-proof to-rise sm:left-[27px]" />
          <ol className="space-y-5">
            {STEPS.map((s, i) => (
              <motion.li
                key={s.title}
                initial={{ opacity: 0, x: 24 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-120px" }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="relative"
              >
                <span className="absolute -left-12 top-5 grid size-10 place-items-center rounded-full border border-line bg-white text-[13px] font-semibold text-ink shadow-soft sm:-left-16 sm:size-14 sm:text-[15px]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div className="rounded-3xl border border-line bg-cream p-5 transition hover:-translate-y-0.5 hover:bg-white hover:shadow-float sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="grid size-10 place-items-center rounded-2xl bg-white text-ink shadow-ring">
                        <s.icon className="size-5" />
                      </span>
                      <h3 className="text-[18px] font-semibold tracking-tight text-ink">{s.title}</h3>
                    </div>
                    {s.agent === "owner" ? (
                      <span className="rounded-full bg-ink px-2.5 py-1 text-[11px] font-semibold text-white">You</span>
                    ) : (
                      <AgentAvatar agent={s.agent} size="md" />
                    )}
                  </div>
                  <p className="mt-3 text-[14px] leading-relaxed text-subtle">{s.text}</p>
                  <span className="mt-4 inline-flex rounded-full border border-dashed border-line bg-white px-2.5 py-1 font-mono text-[11.5px] text-ink-2">{s.out}</span>
                </div>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
