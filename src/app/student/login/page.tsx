"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Check, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import { AgentPill } from "@/components/crew/agent-pill";
import { btn } from "@/components/app/btn";
import { isLiveApi } from "@/lib/api";
import { login, signup } from "@/lib/student-portal/client";
import { fieldClass } from "@/components/student/ui";

const BENEFITS = ["A profile Proof can check", "One work-test score you can reuse", "Every application shows its next step"];
const CREW = [
  ["proof", "Proof", "Verifies your GitHub"],
  ["rise", "Rise", "CV and career tips"],
  ["scout", "Scout", "Brings roles to you"],
  ["captain", "Captain", "Tracks your applications"],
] as const;

export default function StudentLogin() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [error, setError] = useState("");

  const submit = async () => {
    setError("");
    try {
      if (mode === "signup") await signup({ name, email, password });
      else await login(email, password);
      document.cookie = "rc_role=student; path=/; max-age=1209600";
      router.push("/student/profile");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not continue.");
    }
  };

  return (
    <div data-testid="student-signup" className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col bg-white px-6 py-6 sm:px-12">
        <div className="flex items-center justify-between">
          <Logo />
          <Link href="/" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-subtle transition hover:text-ink">
            <ArrowLeft className="size-4" /> Back to site
          </Link>
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="text-[32px] font-semibold leading-tight tracking-[-0.045em] text-ink">{mode === "signup" ? "Create your profile" : "Welcome back"}</h1>
          <p className="mt-2 text-[14.5px] text-subtle">Students only. Hiring tools stay on the other side.</p>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <Link href="/app" className="rounded-2xl border border-line bg-white px-3 py-3 text-center text-[13px] font-medium text-ink transition hover:-translate-y-px hover:border-ink/30 hover:shadow-soft">I&apos;m hiring</Link>
            <span className="rounded-2xl bg-ink px-3 py-3 text-center text-[13px] font-medium text-white shadow-soft">I&apos;m looking for a job</span>
          </div>
          <form
            className="mt-6 space-y-3 rounded-3xl border border-line bg-white p-5 shadow-soft"
            onSubmit={(e) => {
              e.preventDefault();
              void submit();
            }}
          >
            {mode === "signup" && (
              <label className="block">
                <span className="text-[12.5px] font-medium text-ink-2">Name</span>
                <input value={name} onChange={(e) => setName(e.target.value)} required className={`${fieldClass} mt-1.5`} />
              </label>
            )}
            <label className="block">
              <span className="text-[12.5px] font-medium text-ink-2">Email</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className={`${fieldClass} mt-1.5`} />
            </label>
            <label className="block">
              <span className="text-[12.5px] font-medium text-ink-2">Password</span>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} className={`${fieldClass} mt-1.5`} />
            </label>
            {error && <p className="text-[13px] text-bad">{error}</p>}
            <button className={`${btn.primary} w-full`} type="submit">{mode === "signup" ? "Sign up" : "Log in"}</button>
            <button type="button" className={`${btn.ghost} w-full`} onClick={() => setMode(mode === "signup" ? "login" : "signup")}>
              {mode === "signup" ? "I already have an account" : "Create an account"}
            </button>
          </form>
          {!isLiveApi() && (
            <button
              type="button"
              className={`${btn.secondary} mt-3 w-full`}
              onClick={() => {
                void login("aarav.shah@example.com", "demo1234").then(() => router.push("/student"));
              }}
            >
              Continue as Aarav Shah (demo)
            </button>
          )}
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-ink lg:block">
        <div className="absolute inset-0 opacity-[0.08] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:22px_22px]" />
        <div className="absolute -right-32 -top-32 size-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(143,132,255,0.4),transparent)]" />
        <div className="relative flex h-full flex-col justify-center gap-10 p-12 text-white">
          <p className="max-w-md text-[34px] font-semibold leading-[1.08] tracking-[-0.045em]">Get hired on proof, not just your CV.</p>
          <div>
            <p className="pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/50">Your crew</p>
            <ul className="max-w-md space-y-1">
              {CREW.map(([id, name, line]) => (
                <li key={id} className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition hover:bg-white/10">
                  <AgentAvatar agent={id} size="sm" />
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block text-[12.5px] font-semibold">{name}</span>
                    <span className="block truncate text-[11px] text-white/60">{line}</span>
                  </span>
                  <AgentPill agent={id} size="sm" pulse={false}>Ready</AgentPill>
                </li>
              ))}
            </ul>
          </div>
          <ul className="max-w-sm space-y-3">
            {BENEFITS.map((line) => (
              <li key={line} className="flex items-center gap-2.5 text-[14.5px] text-white/80">
                <span className="grid size-6 place-items-center rounded-full bg-white/10"><Check className="size-3.5" /></span>
                {line}
              </li>
            ))}
          </ul>
          <p className="flex items-center gap-1.5 text-[12.5px] text-white/55">
            <ShieldCheck className="size-4" /> Your profile is shared only when you turn on open to work.
          </p>
        </div>
      </div>
    </div>
  );
}
