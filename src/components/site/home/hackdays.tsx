import { Flag, MapPin } from "lucide-react";
import { Reveal } from "@/components/common/reveal";

/** Honest note about where this project comes from. No logos, no claims. */
export function HackDays() {
  return (
    <section className="bg-cream-2/70 pb-20">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <Reveal y={12} className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-line bg-white px-6 py-5 shadow-soft sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand">
              <Flag className="size-5" />
            </span>
            <div className="leading-tight">
              <p className="text-[15px] font-semibold tracking-tight text-ink">Built for Homingo Hack Days 2026</p>
              <p className="mt-1 text-[13px] text-subtle">Agents track · A working prototype with sample data</p>
            </div>
          </div>
          <p className="flex items-center gap-2 text-[13px] font-medium text-ink-2">
            <MapPin className="size-4 text-subtle" /> Team terise, Surat
          </p>
        </Reveal>
      </div>
    </section>
  );
}
