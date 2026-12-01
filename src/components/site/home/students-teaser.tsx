import Link from "next/link";
import { Check } from "lucide-react";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import type { AgentId } from "@/lib/types";

const STEPS: {
  agent: AgentId;
  who: string;
  title: string;
  body: string;
  chips: { label: string; tone: "green" | "ink" }[];
}[] = [
  {
    agent: "proof",
    who: "Proof",
    title: "Build proof profile",
    body: "Projects, skills and a public GitHub link. Nothing is invented. College, skills, projects and a CV.",
    chips: [
      { label: "GitHub", tone: "ink" },
      { label: "CV", tone: "ink" },
    ],
  },
  {
    agent: "scout",
    who: "Scout",
    title: "Take one test",
    body: "Take the task once. The score stays on your profile.",
    chips: [{ label: "Test passed", tone: "green" }],
  },
  {
    agent: "rise",
    who: "Rise",
    title: "See match % and the gaps",
    body: "See the skills you have, and the ones that would raise the match. One click on a role that fits.",
    chips: [{ label: "Match 82%", tone: "green" }],
  },
  {
    agent: "captain",
    who: "Captain",
    title: "Track status to offer",
    body: "Shortlist, task, rounds and offer, each with the date. The tracker updates when a company moves you.",
    chips: [{ label: "Shortlisted", tone: "green" }],
  },
];

const HOW = ["Build your profile", "Match and apply", "Follow every step"];

export function StudentsTeaser() {
  return (
    <section id="for-students" className="scroll-mt-24 py-20 sm:py-28">
      <style>{`
        @keyframes rc-travel {
          0% { top: 8px; }
          100% { top: calc(100% - 16px); }
        }
        @keyframes rc-float {
          50% { transform: translateY(-4px); }
        }
        @keyframes rc-sweep {
          to { transform: rotate(360deg); }
        }
        .rc-travel {
          animation: rc-travel 6s ease-in-out infinite alternate;
        }
        .rc-float {
          animation: rc-float 4.8s ease-in-out infinite;
        }
        .rc-job-cta {
          isolation: isolate;
          overflow: hidden;
        }
        .rc-job-cta::before {
          content: "";
          position: absolute;
          inset: 0;
          border-radius: inherit;
          padding: 1.5px;
          background: conic-gradient(from 0deg, transparent 0 72%, #e7fff2 86%, #128a56 100%);
          -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
          -webkit-mask-composite: xor;
          mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
          mask-composite: exclude;
          animation: rc-sweep 3.8s linear infinite;
          pointer-events: none;
        }
        .rc-job-cta:hover .rc-knob,
        .rc-job-cta:focus-visible .rc-knob {
          left: calc(100% - 48px);
          box-shadow: inset 0 1px 0 #fff, 0 0 0 6px rgba(34,176,125,0.16), 0 8px 22px rgba(18,138,86,0.35);
        }
        .rc-job-cta:hover,
        .rc-job-cta:focus-visible {
          padding-left: 22px;
          padding-right: 58px;
          box-shadow: 0 0 0 1px rgba(18,138,86,0.35), 0 16px 40px -18px rgba(34,176,125,0.95);
        }
      `}</style>
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="relative overflow-hidden rounded-[36px] border border-line bg-[#f7f6f3] px-5 py-8 shadow-float sm:px-10 sm:py-12">
          <div className="pointer-events-none absolute inset-0 bg-dots opacity-70" aria-hidden />
          <div className="pointer-events-none absolute -right-6 top-8 hidden w-[280px] sm:block" aria-hidden>
            <div className="absolute -inset-10 rounded-full bg-[radial-gradient(closest-side,rgba(120,220,160,0.45),transparent)] blur-2xl" />
            <div className="relative grid grid-cols-3 gap-2.5 opacity-80">
              {["h-16", "h-12 mt-4", "h-20", "h-14", "h-20 mt-2", "h-12", "h-10", "h-16", "h-14"].map((size, i) => (
                <span
                  key={size + i}
                  className={`${size} rounded-2xl border border-white/70 bg-white/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] backdrop-blur-md`}
                  style={{ backgroundImage: "linear-gradient(160deg, rgba(255,255,255,0.72), rgba(170,230,190,0.28))" }}
                />
              ))}
            </div>
          </div>

          <div className="relative max-w-xl">
            <span className="inline-flex items-center rounded-full bg-rise-soft px-3 py-1 text-[12px] font-semibold text-[#0e7a53] ring-1 ring-inset ring-rise/20">For students</span>
            <h2 className="mt-4 text-balance text-[32px] font-semibold leading-[1.05] tracking-[-0.045em] text-ink sm:text-[44px]">
              Get hired on proof, <span className="font-serif font-normal italic text-[#0e7a53]">not just your CV.</span>
            </h2>
            <p className="mt-3 text-[16px] leading-relaxed text-subtle">Hiring teams find proof. You show it, then follow the role from apply to offer.</p>
            <ol className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-2">
              {HOW.map((step, i) => (
                <li key={step}>
                  <span className="font-mono text-[11px] text-subtle">0{i + 1}</span> {step}
                </li>
              ))}
            </ol>
          </div>

          <ol className="relative mx-auto mt-10 max-w-3xl">
            <span className="pointer-events-none absolute bottom-3 left-[21px] top-3 w-px bg-[#c7ead9] md:left-1/2" aria-hidden />
            <span className="rc-travel pointer-events-none absolute left-[17px] z-10 size-2.5 rounded-full bg-[#22b07d] shadow-[0_0_0_4px_rgba(34,176,125,0.18),0_0_14px_#22b07d] md:left-[calc(50%-5px)]" aria-hidden />
            <div className="space-y-4 md:space-y-5">
              {STEPS.map((step, i) => {
                const right = i % 2 === 1;
                return (
                  <li key={step.title} className="relative grid grid-cols-[44px_1fr] items-center gap-3 md:grid-cols-[1fr_72px_1fr] md:gap-4">
                    <div className={`relative z-10 flex flex-col items-center md:col-start-2 md:row-start-1 ${right ? "" : ""}`}>
                      <span className="rc-float grid size-11 place-items-center rounded-full bg-white shadow-soft ring-1 ring-[#c7ead9]" style={{ animationDelay: `${i * 0.4}s` }}>
                        <AgentAvatar agent={step.agent} size="sm" />
                      </span>
                      <span className="mt-1 hidden text-[11px] font-medium text-subtle md:block">{step.who}</span>
                    </div>
                    <article className={`relative rounded-2xl border border-line bg-white p-4 shadow-soft after:absolute after:top-1/2 after:hidden after:h-px after:w-6 after:bg-[#c7ead9] md:row-start-1 md:after:block ${right ? "md:col-start-3 md:after:right-full" : "md:col-start-1 md:after:left-full"}`}>
                      <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0e7a53] md:hidden">{step.who}</p>
                      <h3 className="text-[15px] font-semibold tracking-tight text-ink">{step.title}</h3>
                      <p className="mt-1 text-[13px] leading-relaxed text-subtle">{step.body}</p>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {step.chips.map((chip) => (
                          <span
                            key={chip.label}
                            className={
                              chip.tone === "green"
                                ? "inline-flex items-center gap-1 rounded-full bg-[#e7f7ef] px-2 py-0.5 text-[11px] font-semibold text-[#0e7a53] ring-1 ring-inset ring-[#b7e4cf]"
                                : "inline-flex items-center rounded-full bg-ink/[0.04] px-2 py-0.5 text-[11px] font-medium text-ink-2 ring-1 ring-inset ring-ink/10"
                            }
                          >
                            {chip.tone === "green" && <Check className="size-3" strokeWidth={3} />}
                            {chip.label}
                          </span>
                        ))}
                      </div>
                    </article>
                  </li>
                );
              })}
            </div>
          </ol>

          <Link
            href="/student/login"
            className="rc-job-cta relative z-10 mt-8 inline-flex h-[52px] items-center rounded-full bg-[linear-gradient(180deg,rgba(255,255,255,0.82),rgba(223,245,232,0.95))] pl-[58px] pr-[22px] text-[14.5px] font-semibold text-[#0c3d2c] shadow-[0_0_0_1px_rgba(18,138,86,0.28),0_12px_32px_-18px_rgba(34,176,125,0.85)] transition-[padding,box-shadow] duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#128a56]"
          >
            <span className="rc-knob absolute left-[5px] top-[5px] grid size-[42px] place-items-center rounded-full bg-white/55 shadow-[inset_0_1px_0_#fff,0_4px_12px_rgba(16,120,70,0.25)] ring-1 ring-white/80 backdrop-blur-md transition-[left,box-shadow] duration-300 [background-image:radial-gradient(rgba(18,138,86,0.28)_0.6px,transparent_0.7px)] [background-size:5px_5px]">
              <AgentAvatar agent="rise" size="sm" />
            </span>
            I&apos;m looking for a job
          </Link>
        </div>
      </div>
    </section>
  );
}
