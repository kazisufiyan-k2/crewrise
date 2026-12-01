import { Eyebrow } from "@/components/common/reveal";

export function PageHero({ eyebrow, title, sub, children }: { eyebrow: React.ReactNode; title: React.ReactNode; sub: string; children?: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden pb-12 pt-14 sm:pt-20">
      <div className="pointer-events-none absolute inset-0 bg-grid opacity-50 mask-fade-b" />
      <div className="relative mx-auto max-w-4xl px-5 text-center sm:px-8">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mt-6 text-balance text-[42px] font-semibold leading-[1] tracking-[-0.055em] text-ink sm:text-[64px]">{title}</h1>
        <p className="mx-auto mt-5 max-w-xl text-pretty text-[17px] leading-relaxed text-subtle">{sub}</p>
        {children}
      </div>
    </section>
  );
}
