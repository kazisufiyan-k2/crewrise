"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Plus } from "lucide-react";
import { useState } from "react";
import { SectionTitle, Reveal } from "@/components/common/reveal";
import { cn } from "@/lib/utils";

const ITEMS = [
  {
    q: "Is my data safe?",
    a: "The demo uses sample data only. In the student flow, your resume is read in your browser and is never uploaded. In the full product, candidate details would stay with the business that owns the opening.",
  },
  {
    q: "Do agents act without me?",
    a: "No. Captain stops and asks you before every big step, like sending a work test or a message. You can approve, edit or reject, and every decision has a Why? button.",
  },
  {
    q: "How is the score made?",
    a: "Proof checks each claim against public evidence, then scores skills and work test results against a clear rubric. Scores are blind to name and college, and every score lists the reasons for and against. AI can be wrong, so you make the final call.",
  },
  {
    q: "Is it free for students?",
    a: "Yes. The student flow is free and needs no sign up. Add your resume and a job post, and Rise does the rest in your browser.",
  },
  {
    q: "What powers it?",
    a: "Olostep reads public pages so Proof can check claims. Crustdata helps Scout find candidates. Gemini does the reading and reasoning. LangGraph runs the agents and the approval steps. The demo shows these flows with sample data.",
  },
];

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="scroll-mt-20 bg-cream-2/70 pb-12 pt-24 sm:pt-28">
      <div className="mx-auto max-w-3xl px-5 sm:px-8">
        <SectionTitle eyebrow="FAQ" title="Questions people ask." />
        <Reveal className="mt-10 divide-y divide-line overflow-hidden rounded-3xl border border-line bg-white shadow-soft">
          {ITEMS.map((it, i) => {
            const isOpen = open === i;
            return (
              <div key={it.q}>
                <h3>
                  <button
                    onClick={() => setOpen(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left transition hover:bg-cream/60"
                  >
                    <span className="text-[16px] font-semibold tracking-tight text-ink">{it.q}</span>
                    <span className={cn("grid size-7 shrink-0 place-items-center rounded-full border border-line transition", isOpen ? "rotate-45 border-brand bg-brand text-white" : "text-ink-2")}>
                      <Plus className="size-4" />
                    </span>
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden">
                      <p className="max-w-2xl px-6 pb-6 text-[14.5px] leading-relaxed text-subtle">{it.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}
