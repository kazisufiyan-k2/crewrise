import Link from "next/link";
import { ArrowRight, BadgeCheck, ClipboardList, Percent, Repeat } from "lucide-react";
import { Reveal } from "@/components/common/reveal";

const POINTS = [
  { icon: BadgeCheck, t: "Proof profile", d: "Projects, skills and a public GitHub link. Nothing is invented." },
  { icon: Repeat, t: "One reusable test", d: "Take the task once. The score stays on your profile." },
  { icon: Percent, t: "Match % and the gaps", d: "See the skills you have, and the ones that would raise the match." },
  { icon: ClipboardList, t: "Live status tracker", d: "Shortlist, task, rounds and offer, each with the date." },
];

const STEPS = [
  { n: "01", t: "Build your profile", d: "College, skills, projects and a CV." },
  { n: "02", t: "Match and apply", d: "One click on a role that fits." },
  { n: "03", t: "Follow every step", d: "The tracker updates when a company moves you." },
];

export function StudentsTeaser() {
  return (
    <section id="for-students" className="scroll-mt-24 py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Reveal className="rounded-[36px] border border-line bg-white p-7 shadow-float sm:p-12">
          <span className="inline-flex items-center rounded-full bg-rise-soft px-3 py-1 text-[12px] font-semibold text-[#0e7a53] ring-1 ring-inset ring-rise/20">For students</span>
          <h2 className="mt-4 max-w-2xl text-balance text-[32px] font-semibold leading-[1.05] tracking-[-0.045em] text-ink sm:text-[44px]">
            Get hired on proof, <span className="font-serif font-normal italic text-[#0e7a53]">not just your CV.</span>
          </h2>
          <p className="mt-3 max-w-xl text-[16px] leading-relaxed text-subtle">Hiring teams find proof. You show it, then follow the role from apply to offer.</p>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {POINTS.map((p) => (
              <li key={p.t} className="rounded-2xl border border-line bg-cream/50 p-4">
                <p.icon className="size-4 text-[#0e7a53]" />
                <p className="mt-3 text-[14px] font-semibold text-ink">{p.t}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-subtle">{p.d}</p>
              </li>
            ))}
          </ul>
          <ol className="mt-4 grid gap-3 md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="rounded-2xl border border-line px-4 py-3.5">
                <p className="font-mono text-[12px] text-subtle">{s.n}</p>
                <p className="mt-1 text-[14px] font-semibold text-ink">{s.t}</p>
                <p className="mt-0.5 text-[13px] text-subtle">{s.d}</p>
              </li>
            ))}
          </ol>
          <Link href="/student/login" className="group mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-[14.5px] font-semibold text-white transition hover:bg-ink-2">
            I&apos;m looking for a job <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
