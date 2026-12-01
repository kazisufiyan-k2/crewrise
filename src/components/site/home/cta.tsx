import { ArrowRight } from "lucide-react";
import { HiringDemoLink, StudentDemoButton } from "@/components/site/demo-links";
import { Mascot } from "@/components/crew/mascot";
import { Reveal } from "@/components/common/reveal";

export function Cta() {
  return (
    <section className="py-24 sm:py-28">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Reveal className="relative overflow-hidden rounded-[36px] border border-line bg-white px-6 pb-0 pt-14 text-center shadow-float sm:px-12">
          <div className="pointer-events-none absolute inset-0 bg-grid opacity-50 mask-fade-b" />
          <div className="relative">
            <h2 className="mx-auto max-w-3xl text-balance text-[36px] font-semibold leading-[1.02] tracking-[-0.05em] text-ink sm:text-[60px]">
              Your next hire, <span className="font-serif font-normal italic text-subtle">with proof.</span>
            </h2>
            <p className="mx-auto mt-4 max-w-md text-[16px] text-subtle">Open the demo and watch the crew hire an AI engineer — or a designer, marketer, or accountant. Sample data is labelled. No sign up.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <HiringDemoLink className="group inline-flex h-12 items-center gap-2 rounded-full bg-ink px-6 text-[15px] font-medium text-white transition hover:bg-ink-2">
                Hiring team demo <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
              </HiringDemoLink>
              <StudentDemoButton className="inline-flex h-12 items-center rounded-full border border-line bg-white px-6 text-[15px] font-medium text-ink transition hover:border-ink/20">
                Student demo
              </StudentDemoButton>
            </div>
            <div className="mt-12 flex origin-bottom scale-75 items-end justify-center gap-3 pb-6 sm:scale-100 sm:gap-8">
              <Mascot agent="scout" mood="happy" size={120} />
              <Mascot agent="proof" mood="happy" size={120} />
              <Mascot agent="captain" mood="happy" size={136} />
              <Mascot agent="rise" mood="happy" size={120} />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
