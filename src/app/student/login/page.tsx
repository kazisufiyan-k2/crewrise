"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { StandingCrew } from "@/components/crew/mascot";
import { HiringDemoLink, StudentDemoButton } from "@/components/site/demo-links";

export default function StudentLogin() {
  return (
    <div data-testid="student-signup" className="min-h-dvh bg-[#f6f5f2] px-4 py-8">
      <div className="mx-auto grid min-h-[720px] max-w-5xl overflow-hidden rounded-[28px] border border-line bg-white shadow-float lg:grid-cols-2">
        <div className="relative hidden flex-col justify-between bg-ink p-8 text-white lg:flex">
          <div className="absolute inset-0 opacity-[0.08] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:22px_22px]" />
          <p className="relative max-w-sm text-[32px] font-semibold leading-[1.08] tracking-[-0.045em]">Get hired on proof, not just your CV.</p>
          <StandingCrew
            dark
            className="relative gap-2"
            agents={["scout", "captain", "proof", "rise"]}
            moods={{ scout: "working", captain: "idle", proof: "thinking", rise: "idle" }}
            sizes={{ scout: 110, captain: 140, proof: 110, rise: 110 }}
          />
          <p className="relative text-[13px] text-white/60">Scout finds roles. Proof checks GitHub. Rise writes the CV. Captain tracks each application.</p>
        </div>
        <div className="flex flex-col px-6 py-6 sm:px-10">
          <div className="flex items-center justify-between">
            <Logo />
            <Link href="/" className="inline-flex items-center gap-1.5 text-[13px] text-subtle transition hover:text-ink"><ArrowLeft className="size-4" /> Back</Link>
          </div>
          <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-6">
            <h1 className="text-[28px] font-semibold tracking-[-0.04em] text-ink">Enter the demo</h1>
            <p className="mt-1 text-[13px] text-subtle">No account needed. Pick a side and look around. Real email, Google and personal accounts come in Phase 2.</p>

            <StudentDemoButton className="group mt-8 flex h-14 w-full items-center justify-between rounded-2xl bg-ink px-5 text-[15px] font-medium text-white transition hover:bg-ink-2">
              <span>Try demo as student</span>
              <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
            </StudentDemoButton>
            <HiringDemoLink className="mt-3 flex h-14 w-full items-center justify-between rounded-2xl border border-line bg-white px-5 text-[15px] font-medium text-ink shadow-soft transition hover:border-ink/20">
              <span>Try demo as HR</span>
              <ArrowRight className="size-4 text-subtle" />
            </HiringDemoLink>
            <p className="mt-3 text-[12.5px] text-subtle">Student opens Aarav&apos;s seeded career profile. HR opens Demo Co.&apos;s labelled hiring workspace.</p>


            <p className="mt-10 rounded-2xl border border-dashed border-line bg-cream/50 px-4 py-3 text-[12.5px] leading-relaxed text-subtle">
              Email signup, Google sign-in and personal accounts — <span className="font-medium text-ink-2">Coming in Phase 2</span>
            </p>

            <p className="mt-8 flex items-center gap-1.5 text-[12px] text-subtle">
              <ShieldCheck className="size-3.5" /> We never post or message anyone without your approval.
            </p>
            <p className="mt-10 text-[12px] text-subtle">© 2026 RiseCrew. All rights reserved.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
