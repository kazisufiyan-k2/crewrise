"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Logo } from "@/components/brand/logo";
import { Mascot } from "@/components/crew/mascot";
import { login } from "@/lib/student-portal/client";
import { HiringDemoLink } from "@/components/site/demo-links";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4.5" aria-hidden>
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.07H2.18A11 11 0 0 0 1 12c0 1.78.43 3.45 1.18 4.93l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
    </svg>
  );
}

export default function LoginPage() {
  const router = useRouter();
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
          <h1 className="text-[34px] font-semibold leading-tight tracking-[-0.045em] text-ink">Welcome back</h1>
          <p className="mt-2 text-[15px] text-subtle">Choose how you use RiseCrew.</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <HiringDemoLink className="rounded-2xl border border-line bg-white px-3 py-3 text-[13px] font-medium text-ink">I&apos;m hiring</HiringDemoLink>
            <Link href="/student/login" className="rounded-2xl border border-line bg-white px-3 py-3 text-[13px] font-medium text-ink">I&apos;m looking for a job</Link>
          </div>
          <p className="mt-3 text-[12.5px] text-subtle">This is a demo. Judges can jump in, or sign up themselves.</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              type="button"
              className="rounded-2xl border border-line bg-white px-3 py-2.5 text-center text-[12.5px] font-medium text-ink"
              onClick={() => {
                void login("aarav.shah@example.com", "demo1234").then(() => {
                  document.cookie = "rc_role=student; path=/; max-age=1209600";
                  router.push("/student");
                }).catch(() => toast.error("Demo student is not available"));
              }}
            >
              Try demo as student
            </button>
            <HiringDemoLink className="rounded-2xl border border-line bg-white px-3 py-2.5 text-center text-[12.5px] font-medium text-ink">Try demo as hiring team</HiringDemoLink>
          </div>

          <button
            type="button"
            onClick={() => toast("Google sign in comes with the backend", { description: "For now, use the demo. It has everything." })}
            className="mt-8 inline-flex h-12 w-full items-center justify-center gap-2.5 rounded-2xl border border-line bg-white text-[14.5px] font-medium text-ink shadow-soft transition hover:border-ink/20"
          >
            <GoogleIcon /> Continue with Google
          </button>

          <div className="my-6 flex items-center gap-3 text-[12px] text-subtle">
            <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              toast("Email login comes with the backend", { description: "Opening the demo instead." });
              router.push("/app");
            }}
            className="space-y-3"
          >
            <label className="block">
              <span className="text-[13px] font-medium text-ink-2">Work email</span>
              <span className="mt-1.5 flex h-12 items-center gap-2 rounded-2xl border border-line bg-white px-4 focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10">
                <Mail className="size-4 text-subtle" />
                <input type="email" placeholder="you@yourshop.in" className="h-full flex-1 bg-transparent text-[14.5px] outline-none placeholder:text-subtle/70" />
              </span>
            </label>
            <button type="submit" className="h-12 w-full rounded-2xl bg-ink text-[14.5px] font-medium text-white transition hover:bg-ink-2">
              Send magic link
            </button>
          </form>

          <HiringDemoLink className="group mt-6 flex items-center justify-between rounded-2xl border border-dashed border-brand/30 bg-brand-soft/60 px-4 py-3.5 transition hover:bg-brand-soft">
            <span>
              <span className="block text-[14px] font-semibold text-ink">Continue with demo</span>
              <span className="block text-[12.5px] text-subtle">No login. Labelled sample data for Demo Co., across several roles.</span>
            </span>
            <ArrowRight className="size-4 text-brand transition group-hover:translate-x-0.5" />
          </HiringDemoLink>

          <p className="mt-8 flex items-center gap-1.5 text-[12px] text-subtle">
            <ShieldCheck className="size-3.5" /> We never post or message anyone without your approval.
          </p>
        </motion.div>
      </div>

      <div className="relative hidden overflow-hidden bg-ink lg:block">
        <div className="absolute inset-0 opacity-[0.08] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:22px_22px]" />
        <div className="absolute -right-32 -top-32 size-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(143,132,255,0.4),transparent)]" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <p className="max-w-md text-[34px] font-semibold leading-[1.08] tracking-[-0.045em]">
            &ldquo;Find me an AI engineer who <span className="font-serif font-normal italic text-white/70">really</span> shipped the work.&rdquo;
          </p>
          <div className="flex items-end justify-center gap-4">
            <Mascot agent="scout" mood="working" size={130} />
            <Mascot agent="captain" mood="idle" size={150} />
            <Mascot agent="proof" mood="thinking" size={130} />
          </div>
          <div className="grid grid-cols-3 gap-3 text-[12.5px] text-white/60">
            <p><b className="block text-[15px] text-white">Scout</b>finds people</p>
            <p><b className="block text-[15px] text-white">Proof</b>checks claims</p>
            <p><b className="block text-[15px] text-white">You</b>approve</p>
          </div>
        </div>
      </div>
    </div>
  );
}
