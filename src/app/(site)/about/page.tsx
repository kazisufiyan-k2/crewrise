import type { Metadata } from "next";
import { ArrowRight, BadgeCheck, GraduationCap, HandHeart, MapPin, Scale, Store, UserCheck } from "lucide-react";
import { PageHero } from "@/components/site/page-hero";
import { HiringDemoLink } from "@/components/site/demo-links";
import { Reveal, SectionTitle } from "@/components/common/reveal";
import { Mascot } from "@/components/crew/mascot";
import { RiseWordmark } from "@/components/site/about/wordmark";
import { AGENTS } from "@/lib/agents";

export const metadata: Metadata = { title: "About us" };

const RULES = [
  { n: "01", icon: BadgeCheck, agent: "proof", t: "Proof over promises", d: "Every claim should have evidence, and every score should have reasons.", live: "Claims are marked Verified, Unclear or False, with a source." },
  { n: "02", icon: UserCheck, agent: "captain", t: "Humans decide", d: "AI does the busy work. People make the calls about people.", live: "Approve, Edit or Reject on every big step." },
  { n: "03", icon: Scale, agent: "rise", t: "Fair for everyone", d: "Blind scoring and clear rubrics, so small town talent gets the same look.", live: "A blind fair score hides name and college." },
] as const;

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow={
          <>
            <MapPin className="size-3.5" /> Made in Surat
          </>
        }
        title={
          <>
            Hiring should reward <span className="font-serif font-normal italic text-subtle">skill,</span> not paperwork.
          </>
        }
        sub="RiseCrew helps small businesses hire people they can trust, and helps students from small towns get a fair look."
      />

      <section className="pb-20">
        <div className="mx-auto grid max-w-6xl gap-4 px-5 sm:px-8 md:grid-cols-2">
          <Reveal className="rounded-[32px] border border-line bg-white p-8 shadow-soft">
            <span className="grid size-11 place-items-center rounded-2xl bg-brand-soft text-brand">
              <Store className="size-5" />
            </span>
            <h2 className="mt-6 text-[26px] font-semibold tracking-[-0.04em] text-ink">For small businesses</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-subtle">
              Any small business, startup, or team that hires may not have an HR team. They still need to hire well. RiseCrew gives them a crew that finds people, tests real work and checks every claim, while the owner keeps the final say.
            </p>
          </Reveal>
          <Reveal delay={0.08} className="rounded-[32px] border border-line bg-white p-8 shadow-soft">
            <span className="grid size-11 place-items-center rounded-2xl bg-brand-soft text-brand">
              <GraduationCap className="size-5" />
            </span>
            <h2 className="mt-6 text-[26px] font-semibold tracking-[-0.04em] text-ink">For tier 3 students</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-subtle">
              Many skilled students are filtered out by college name or missing keywords. With work tests and blind scoring, what they can do matters more than where they studied.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <SectionTitle eyebrow="What we believe" title="Three simple rules we build by." />
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {RULES.map((r, i) => {
              const a = AGENTS[r.agent];
              return (
                <Reveal key={r.t} delay={i * 0.06} className="relative flex flex-col overflow-hidden rounded-[28px] border border-line bg-white p-7 shadow-soft">
                  <span className="pointer-events-none absolute right-5 top-3 select-none text-[84px] font-semibold leading-none tracking-[-0.06em]" style={{ color: `${a.hex}14` }}>
                    {r.n}
                  </span>
                  <span className={`relative grid size-12 place-items-center rounded-2xl ${a.soft} ${a.text}`}>
                    <r.icon className="size-6" />
                  </span>
                  <p className="relative mt-6 font-mono text-[12px] font-semibold" style={{ color: a.hex }}>
                    RULE {r.n}
                  </p>
                  <h3 className="relative mt-1.5 text-[22px] font-semibold tracking-[-0.035em] text-ink">{r.t}</h3>
                  <p className="relative mt-2 text-[14.5px] leading-relaxed text-subtle">{r.d}</p>
                  <p className={`relative mt-auto rounded-2xl ${a.soft} px-4 py-3 text-[13px] leading-snug text-ink-2`} style={{ marginTop: 24 }}>
                    <b className="font-semibold" style={{ color: a.hex }}>
                      In the product:{" "}
                    </b>
                    {r.live}
                  </p>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      <section className="pb-24 pt-8" id="team">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <Reveal className="overflow-hidden rounded-[36px] border border-line bg-white shadow-soft">
            <div className="grid lg:grid-cols-[1.15fr_1fr]">
              <div className="min-w-0 p-8 sm:p-12">
                <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.16em] text-brand">
                  <HandHeart className="size-4" /> Our mission
                </p>
                <h2 className="mt-4 text-balance text-[30px] font-semibold leading-[1.1] tracking-[-0.04em] text-ink sm:text-[40px]">
                  Help small businesses hire with proof, and give tier 3 students a <span className="font-serif font-normal italic text-subtle">fair look.</span>
                </h2>
                <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-subtle">
                  We are team <b className="font-semibold text-ink">terise</b>, led by Kazi Sufiyan, building from Surat, Gujarat. We see this problem around us: owners who hire on gut feel, and capable students who never get a call. RiseCrew is our answer for the Homingo Hack Days 2026, Agents track.
                </p>
                <div className="mt-6 flex flex-wrap gap-2">
                  {["Team terise", "Kazi Sufiyan", "Surat, Gujarat", "Homingo Hackathon Edition 01", "Agents track"].map((t) => (
                    <span key={t} className="rounded-full border border-line bg-cream px-3 py-1 text-[12.5px] font-medium text-ink-2">
                      {t}
                    </span>
                  ))}
                </div>
                <HiringDemoLink className="group mt-8 inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-[14px] font-medium text-white transition hover:bg-ink-2">
                  Try the demo <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
                </HiringDemoLink>
              </div>
              <div className="relative flex min-h-[320px] min-w-0 flex-col overflow-hidden bg-cream-2/70 px-6 pt-8 sm:min-h-[380px]">
                <div className="absolute inset-0 bg-dots opacity-40" />
                <div className="relative flex flex-1 flex-col items-center justify-center py-6">
                  <RiseWordmark />
                </div>
                <div className="relative flex items-end justify-center gap-2">
                  <Mascot agent="scout" mood="idle" size={110} className="relative" />
                  <Mascot agent="captain" mood="happy" size={130} className="relative" />
                  <Mascot agent="proof" mood="idle" size={110} className="relative" />
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
