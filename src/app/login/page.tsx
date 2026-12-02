"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { StandingCrew } from "@/components/crew/mascot";
import { HiringDemoLink, StudentDemoButton } from "@/components/site/demo-links";


export default function LoginPage() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col px-6 py-6 sm:px-12">
        <div className="flex items-center justify-between">
          <Logo />
          <Link href="/" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-subtle hover:text-ink">
            <ArrowLeft className="size-3.5" /> Back to site
          </Link>
        </div>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12"
        >
          <h1 className="text-[34px] font-semibold leading-tight tracking-[-0.045em] text-ink">Enter the demo</h1>
          <p className="mt-2 text-[15px] text-subtle">No account needed. Pick a side and look around. Real email, Google and personal accounts come in Phase 2.</p>

          <HiringDemoLink className="group mt-8 flex h-14 w-full items-center justify-between rounded-2xl bg-ink px-5 text-[15px] font-medium text-white transition hover:bg-ink-2">
            <span>Try demo as HR</span>
            <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
          </HiringDemoLink>
          <StudentDemoButton className="mt-3 flex h-14 w-full items-center justify-between rounded-2xl border border-line bg-white px-5 text-[15px] font-medium text-ink shadow-soft transition hover:border-ink/20">
            <span>Try demo as student</span>
            <ArrowRight className="size-4 text-subtle" />
          </StudentDemoButton>
          <p className="mt-3 text-[12.5px] text-subtle">HR opens Demo Co.&apos;s labelled hiring workspace. Student opens Aarav&apos;s seeded career profile.</p>

          <p className="mt-10 rounded-2xl border border-dashed border-line bg-cream/50 px-4 py-3 text-[12.5px] leading-relaxed text-subtle">
            Email signup, Google sign-in and personal accounts — <span className="font-medium text-ink-2">Coming in Phase 2</span>
          </p>

          <p className="mt-8 flex items-center gap-1.5 text-[12px] text-subtle">
            <ShieldCheck className="size-3.5" /> We never post or message anyone without your approval.
          </p>
          <p className="mt-10 text-[12px] text-subtle">© 2026 RiseCrew. All rights reserved.</p>
        </motion.div>
      </div>

      <div className="relative hidden overflow-hidden bg-ink lg:block">
        <div className="absolute inset-0 opacity-[0.08] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:22px_22px]" />
        <div className="absolute -right-32 -top-32 size-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(143,132,255,0.4),transparent)]" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <p className="max-w-md text-[34px] font-semibold leading-[1.08] tracking-[-0.045em]">
            &ldquo;Find me an AI engineer who <span className="font-serif font-normal italic text-white/70">really</span> shipped the work.&rdquo;
          </p>
          <StandingCrew
            dark
            className="relative gap-3"
            agents={["scout", "captain", "proof", "rise"]}
            moods={{ scout: "working", captain: "idle", proof: "thinking", rise: "idle" }}
            sizes={{ scout: 118, captain: 142, proof: 118, rise: 118 }}
            status={{ scout: "finds people", captain: "plans with you", proof: "checks claims", rise: "coaches students" }}
          />
        </div>
      </div>
    </div>
  );
}
