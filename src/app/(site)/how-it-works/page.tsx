import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { PageHero } from "@/components/site/page-hero";
import { HowItWorks } from "@/components/site/home/how";
import { Safety } from "@/components/site/home/safety";
import { Cta } from "@/components/site/home/cta";
import { Mascot } from "@/components/crew/mascot";
import { Reveal, SectionTitle } from "@/components/common/reveal";
import { AGENTS, CREW } from "@/lib/agents";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "How it works" };

const SAMPLE: Record<string, { label: string; lines: string[] }> = {
  captain: { label: "Sample plan", lines: ["1. Scout builds skills checklist", "2. Scout finds candidates", "3. Proof verifies top 5", "4. Ask owner to approve work test"] },
  scout: { label: "Sample checklist", lines: ["Must have: Tally Prime", "Must have: GSTR-1 and 3B", "Must have: Bank reconciliation", "Good to have: E-way bills"] },
  proof: { label: "Sample claim check", lines: ["Tally Prime, 3 yrs: Verified", "40+ clients: Unclear", "CA Inter cleared: False", "Source: Checked with Olostep"] },
  rise: { label: "Sample student result", lines: ["Match: 53% (sample)", "Unclear: GSTR-1, Pivot tables", "Missing: Bank reconciliation", "Better resume, PDF and Word"] },
};

const TOOLS = [
  { name: "Olostep", who: "Proof", text: "Reads portfolio sites, work samples and public pages, and returns clean text so Proof can match each claim with evidence and a source link." },
  { name: "Crustdata", who: "Scout", text: "Searches public professional profiles near the job location, so Scout can find people who never applied." },
  { name: "Gemini", who: "All agents", text: "Reads resumes and job posts, writes checklists and questions, and explains each score in plain words." },
  { name: "LangGraph", who: "Captain", text: "Runs the plan as a graph with approval stops, retries and fallbacks, so every step is tracked." },
];

export default function HowPage() {
  return (
    <>
      <PageHero
        eyebrow="How it works"
        title={
          <>
            A hiring team that <span className="font-serif font-normal italic text-subtle">shows</span> its work.
          </>
        }
        sub="Captain plans, Scout finds, Proof verifies, and you approve. Here is each step and each agent in detail."
      />
      <HowItWorks />

      <section className="py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <SectionTitle eyebrow="The crew in detail" title="What each agent does, and what it hands you." />
          <div className="mt-14 space-y-5">
            {CREW.map((id, i) => {
              const a = AGENTS[id];
              return (
                <Reveal key={id} id={id} className="grid scroll-mt-28 items-center gap-6 overflow-hidden rounded-[32px] border border-line bg-white p-6 shadow-soft md:grid-cols-[220px_1fr_1fr] md:p-8">
                  <div className={cn("relative flex h-48 items-end justify-center rounded-3xl", a.soft)}>
                    <Mascot agent={id} mood={i % 2 ? "working" : "idle"} size={140} />
                  </div>
                  <div>
                    <p className={cn("text-[12px] font-semibold uppercase tracking-[0.14em]", a.text)}>{a.role}</p>
                    <h3 className="mt-1 text-[28px] font-semibold tracking-[-0.04em] text-ink">{a.name}</h3>
                    <p className="mt-2 text-[14.5px] leading-relaxed text-subtle">{a.description}</p>
                    <ul className="mt-4 space-y-1.5">
                      {a.does.map((d) => (
                        <li key={d} className="flex gap-2 text-[13.5px] text-ink-2">
                          <Check className={cn("mt-0.5 size-3.5", a.text)} strokeWidth={3} /> {d}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-3xl border border-line bg-cream/70 p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">{SAMPLE[id].label}</p>
                    <ul className="mt-3 space-y-2 font-mono text-[12.5px] text-ink-2">
                      {SAMPLE[id].lines.map((l) => (
                        <li key={l} className="rounded-xl bg-white px-3 py-2 shadow-soft">
                          {l}
                        </li>
                      ))}
                    </ul>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <section className="scroll-mt-20 py-20" id="tools">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <SectionTitle eyebrow="Tools" title="Real tools, used for a clear reason." sub="Every tool call shows up in the activity log with the agent and the source." />
          <div className="mt-12 grid gap-4 md:grid-cols-2">
            {TOOLS.map((t, i) => (
              <Reveal key={t.name} delay={i * 0.06} className="rounded-3xl border border-line bg-white p-6 shadow-soft">
                <div className="flex items-baseline justify-between">
                  <h3 className="text-[22px] font-semibold tracking-[-0.04em] text-ink">{t.name}</h3>
                  <span className="text-[12px] font-medium text-subtle">Used by {t.who}</span>
                </div>
                <p className="mt-2 text-[14px] leading-relaxed text-subtle">{t.text}</p>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-8 text-center">
            <Link href="/app?template=acc-surat" className="group inline-flex items-center gap-1.5 text-[14px] font-medium text-ink underline-offset-4 hover:underline">
              See the activity log in the demo <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
            </Link>
          </Reveal>
        </div>
      </section>
      <Safety />
      <Cta />
    </>
  );
}
