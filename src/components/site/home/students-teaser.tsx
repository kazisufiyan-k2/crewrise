import Link from "next/link";
import { ArrowRight, Check, CircleHelp, Download, FileText, FileType2, Plus, X } from "lucide-react";
import { Mascot } from "@/components/crew/mascot";
import { MatchRing } from "@/components/common/match-ring";
import { Reveal } from "@/components/common/reveal";

const chip = "inline-flex h-6 items-center gap-1 rounded-full px-2 text-[11px] font-medium";

function Cell({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="relative flex flex-col rounded-2xl border border-line bg-white p-4 text-ink shadow-soft">
      {n < 4 && (
        <span className="absolute -right-[19px] top-1/2 z-10 hidden size-6 -translate-y-1/2 place-items-center rounded-full bg-[#0e7a53] text-white ring-2 ring-white md:grid">
          <ArrowRight className="size-3.5" />
        </span>
      )}
      <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-subtle">
        <span className="grid size-5 place-items-center rounded-full bg-rise-soft text-[10.5px] font-bold text-[#0e7a53]">{n}</span>
        {title}
      </p>
      <div className="mt-3 flex flex-1 flex-col justify-center">{children}</div>
    </div>
  );
}

export function StudentsTeaser() {
  return (
    <section className="py-24 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Reveal className="relative overflow-hidden rounded-[36px] border border-line bg-gradient-to-br from-[#EAF8F1] via-[#FBF8F3] to-white p-7 text-ink shadow-float sm:p-12">
          <div className="pointer-events-none absolute inset-0 bg-grid opacity-50 mask-fade-b" />
          <div className="pointer-events-none absolute -right-16 -top-24 size-[420px] rounded-full bg-[radial-gradient(closest-side,rgba(34,176,125,0.18),transparent)]" />
          <div className="pointer-events-none absolute -left-20 -bottom-24 size-[340px] rounded-full bg-[radial-gradient(closest-side,rgba(34,176,125,0.10),transparent)]" />

          <div className="relative grid items-center gap-8 lg:grid-cols-[1fr_auto]">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-rise-soft px-3 py-1 text-[12px] font-semibold text-[#0e7a53] ring-1 ring-inset ring-rise/20">For students · Free</span>
              <h2 className="mt-4 max-w-2xl text-balance text-[34px] font-semibold leading-[1.04] tracking-[-0.045em] text-ink sm:text-[48px]">
                Know your match <span className="font-serif font-normal italic text-[#0e7a53]">before</span> you apply.
              </h2>
              <p className="mt-4 max-w-xl text-[16.5px] leading-relaxed text-subtle">
                Add your resume and a job post. Rise shows what matches, what is missing, and adds only what you confirm.
              </p>
              <Link href="/students" className="group mt-7 inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-[14.5px] font-semibold text-white transition hover:bg-ink-2">
                See how it works <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
              </Link>
            </div>
            <Mascot agent="rise" mood="happy" size={170} className="hidden lg:block" />
          </div>

          <div className="relative mt-10 grid gap-3 md:grid-cols-4">
            <Cell n={1} title="Add two things">
              <div className="space-y-2">
                <div className="flex items-center gap-2.5 rounded-xl border border-line bg-cream/60 px-3 py-2.5">
                  <FileText className="size-4 text-ink-2" />
                  <span className="text-[12.5px] font-medium">Resume</span>
                  <span className="ml-auto text-[11px] text-subtle">PDF or Word</span>
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-line bg-cream/60 px-3 py-2.5">
                  <FileText className="size-4 text-ink-2" />
                  <span className="text-[12.5px] font-medium">Job post</span>
                  <span className="ml-auto text-[11px] text-subtle">Paste</span>
                </div>
              </div>
            </Cell>
            <Cell n={2} title="See the match">
              <div className="flex flex-col items-center">
                <MatchRing value={53} size={96} stroke={9} color="#22b07d" label="sample" />
                <div className="mt-3 flex flex-wrap justify-center gap-1">
                  <span className={`${chip} bg-ok/10 text-[#0d7a4d]`}>
                    <Check className="size-3" strokeWidth={3} /> Matched
                  </span>
                  <span className={`${chip} bg-warn/12 text-[#9a6200]`}>
                    <CircleHelp className="size-3" strokeWidth={2.6} /> Unclear
                  </span>
                  <span className={`${chip} bg-bad/10 text-bad`}>
                    <X className="size-3" strokeWidth={3} /> Missing
                  </span>
                </div>
              </div>
            </Cell>
            <Cell n={3} title="You decide">
              <div className="space-y-2">
                <span className={`${chip} h-7 w-full justify-center border border-bad/20 bg-bad/5 text-bad`}>PyTorch</span>
                <div className="flex gap-1.5">
                  <span className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-full bg-ok text-[11.5px] font-semibold text-white">
                    <Plus className="size-3" strokeWidth={3} /> Add to resume
                  </span>
                </div>
                <p className="text-center text-[11px] text-subtle">Only what you confirm</p>
              </div>
            </Cell>
            <Cell n={4} title="Get your file">
              <div className="space-y-2">
                <span className="flex h-9 items-center justify-center gap-1.5 rounded-full bg-ink text-[12px] font-semibold text-white">
                  <Download className="size-3.5" /> Download PDF
                </span>
                <span className="flex h-9 items-center justify-center gap-1.5 rounded-full border border-line bg-white text-[12px] font-semibold text-ink">
                  <FileType2 className="size-3.5" /> Download Word
                </span>
              </div>
            </Cell>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
