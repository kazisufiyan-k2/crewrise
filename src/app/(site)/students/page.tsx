import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Check, Download, FileText, FileType2, GraduationCap, Lock, ShieldCheck, Sparkles, Target, UserCheck, X, CircleHelp } from "lucide-react";
import { Mascot } from "@/components/crew/mascot";
import { MatchRing } from "@/components/common/match-ring";
import { Reveal, SectionTitle, Eyebrow } from "@/components/common/reveal";

export const metadata: Metadata = { title: "For Students" };

const chip = "inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[12px] font-medium";

const STEPS = [
  { icon: FileText, t: "Add your resume and a job post", d: "Upload a PDF or Word file, or paste the text. Paste the job post you want." },
  { icon: Target, t: "See your match", d: "Rise reads the job post and checks each skill. Green is matched, yellow is unclear, red is missing." },
  { icon: UserCheck, t: "You decide, skill by skill", d: "For each gap, choose \"I have this, add it\" or \"I want to learn this\". Add one short line about where you used it." },
  { icon: Sparkles, t: "Rise writes the better resume", d: "See Before and After side by side. New lines are highlighted and placed in Skills, Projects or Experience." },
  { icon: Download, t: "Download it", d: "Get a clean one page PDF or a Word file. Your new match % counts up on screen." },
];

export default function StudentsPage() {
  return (
    <>
      <section className="relative overflow-hidden pb-16 pt-14 sm:pt-20">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-50 mask-fade-b" />
        <div className="pointer-events-none absolute -right-40 top-0 size-[600px] rounded-full bg-[radial-gradient(closest-side,rgba(34,176,125,0.16),transparent)]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <Eyebrow>
              <GraduationCap className="size-3.5 text-rise" /> Rise · Career Coach Agent
            </Eyebrow>
            <h1 className="mt-6 text-balance text-[44px] font-semibold leading-[0.98] tracking-[-0.055em] text-ink sm:text-[66px]">
              Your skills deserve a <span className="font-serif font-normal italic text-rise">fair</span> look.
            </h1>
            <p className="mt-5 max-w-lg text-[17px] leading-relaxed text-subtle">
              Add your resume and a job post. Rise shows how well you match, what is missing, and writes a better resume with only what you confirm. Free for students.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/student/login" className="group inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-[15px] font-medium text-white transition hover:bg-ink-2">
                I&apos;m looking for a job <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
              </Link>
              <Link href="/how-it-works#rise" className="inline-flex h-12 items-center rounded-full border border-line bg-white px-6 text-[15px] font-medium text-ink">
                How Rise works
              </Link>
            </div>
          </div>

          <Reveal className="relative pt-14">
            <div className="absolute -top-1 right-8 z-10 hidden sm:block">
              <Mascot agent="rise" mood="happy" size={116} shadow={false} />
            </div>
            <div className="relative rounded-[32px] border border-line bg-white p-6 shadow-float">
              <div className="flex items-center justify-between">
                <div>
                  <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em] text-subtle">
                    Resume vs job
                    <span className="rounded-full bg-rise-soft px-2 py-0.5 text-[10.5px] tracking-normal text-[#0e7a53]">Sample</span>
                  </p>
                  <p className="mt-1 text-[16px] font-semibold text-ink">Junior Accountant, Surat</p>
                </div>
              </div>
              <div className="mt-5 flex items-center gap-5">
                <MatchRing value={80} from={53} size={120} stroke={11} color="#22b07d" label="new match" />
                <div className="space-y-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    <span className={`${chip} bg-ok/10 text-[#0d7a4d]`}>
                      <Check className="size-3" strokeWidth={3} /> Tally Prime
                    </span>
                    <span className={`${chip} bg-ok/10 text-[#0d7a4d]`}>
                      <Check className="size-3" strokeWidth={3} /> Excel
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <span className={`${chip} bg-warn/12 text-[#9a6200]`}>
                      <CircleHelp className="size-3" strokeWidth={2.6} /> GSTR-1
                    </span>
                    <span className={`${chip} bg-bad/10 text-bad`}>
                      <X className="size-3" strokeWidth={3} /> Bank reco
                    </span>
                  </div>
                </div>
              </div>
              <div className="mt-5 rounded-2xl bg-cream p-4 text-[13px]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">Skills</p>
                <p className="mt-1.5 text-ink-2">
                  Tally Prime, MS Excel, Typing,{" "}
                  <span className="rounded-md bg-rise-soft px-1 py-px font-medium text-[#0e7a53] ring-1 ring-rise/30">GSTR-1</span>,{" "}
                  <span className="rounded-md bg-rise-soft px-1 py-px font-medium text-[#0e7a53] ring-1 ring-rise/30">Bank reconciliation</span>
                </p>
                <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">Experience</p>
                <p className="mt-1.5 text-ink-2">
                  <span className="rounded-md bg-rise-soft px-1.5 py-0.5 font-medium text-[#0e7a53] ring-1 ring-rise/30 box-decoration-clone">Reconciled the bank statement with the cash book every month.</span>
                </p>
              </div>
              <div className="mt-4 flex gap-2">
                <span className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-ink text-[12.5px] font-semibold text-white">
                  <Download className="size-3.5" /> Download PDF
                </span>
                <span className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full border border-line bg-white text-[12.5px] font-semibold text-ink">
                  <FileType2 className="size-3.5" /> Download Word
                </span>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <SectionTitle eyebrow="How it works" title="Five clear steps." sub="Everything runs in your browser. You stay in control of every line." />
          <ol id="steps" className="mt-12 grid scroll-mt-24 gap-4 md:grid-cols-2 lg:grid-cols-5">
            {STEPS.map((s, i) => (
              <Reveal key={s.t} delay={i * 0.06} y={16} className="relative rounded-3xl border border-line bg-white p-5 shadow-soft">
                <div className="flex items-center justify-between">
                  <span className="grid size-10 place-items-center rounded-2xl bg-rise-soft text-[#0e7a53]">
                    <s.icon className="size-[18px]" />
                  </span>
                  <span className="font-mono text-[12px] text-subtle">0{i + 1}</span>
                </div>
                <h3 className="mt-4 text-[15.5px] font-semibold leading-snug tracking-tight text-ink">{s.t}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-subtle">{s.d}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="pb-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="grid gap-4 md:grid-cols-3">
            {[
              { icon: ShieldCheck, t: "Only what you confirm", d: "Rise never invents skills. It adds a skill only when you say you have it, and writes your own words as a clean line." },
              { icon: BookOpen, t: "A plan for the rest", d: "Skills you do not have yet go to a simple learning plan. Add them later, when you can show them." },
              { icon: Lock, t: "Stays on your device", d: "Your resume is read in your browser. The match, rewrite and downloads all happen on your device." },
            ].map((s, i) => (
              <Reveal key={s.t} delay={i * 0.06} className="rounded-3xl bg-ink p-6 text-white">
                <span className="grid size-10 place-items-center rounded-2xl bg-white/10 text-emerald-300">
                  <s.icon className="size-5" />
                </span>
                <h3 className="mt-4 text-[16.5px] font-semibold">{s.t}</h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-white/65">{s.d}</p>
              </Reveal>
            ))}
          </div>
          <Reveal className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-line bg-white p-6 shadow-soft">
            <p className="max-w-xl text-[15px] leading-relaxed text-ink-2">
              <b className="font-semibold text-ink">Built in Surat for students from every town.</b> When a business reviews you, Proof scores your work blind. College name is hidden.
            </p>
            <Link href="/student/login" className="group inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-medium text-white transition hover:bg-ink-2">
              I&apos;m looking for a job <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
            </Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
