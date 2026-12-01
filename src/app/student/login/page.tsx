"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Mascot } from "@/components/crew/mascot";
import { btn } from "@/components/app/btn";
import { login, signup } from "@/lib/student-portal/client";
import { HiringDemoLink } from "@/components/site/demo-links";

export default function StudentLogin() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [error, setError] = useState("");
  const still = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const submit = async () => {
    setError("");
    try {
      if (mode === "signup") await signup({ name, email, password });
      else await login(email, password);
      if (remember) localStorage.setItem("risecrew-remember-email", email);
      document.cookie = "rc_role=student; path=/; max-age=1209600";
      router.push(mode === "signup" ? "/student/profile" : "/student");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not continue.");
    }
  };

  const demoStudent = async () => {
    setError("");
    try {
      await login("aarav.shah@example.com", "demo1234");
      document.cookie = "rc_role=student; path=/; max-age=1209600";
      router.push("/student");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo student is not available.");
    }
  };

  return (
    <div data-testid="student-signup" className="min-h-dvh bg-[#f6f5f2] px-4 py-8">
      <div className="mx-auto grid min-h-[720px] max-w-5xl overflow-hidden rounded-[28px] border border-line bg-white shadow-float lg:grid-cols-2">
        <div className="relative hidden flex-col justify-between bg-ink p-8 text-white lg:flex">
          <div className="absolute inset-0 opacity-[0.08] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:22px_22px]" />
          <p className="relative max-w-sm text-[32px] font-semibold leading-[1.08] tracking-[-0.045em]">Get hired on proof, not just your CV.</p>
          <div className="relative flex items-end justify-center gap-2">
            <Mascot agent="scout" mood={still ? "idle" : "working"} size={110} still={still} />
            <Mascot agent="captain" mood="idle" size={140} still={still} />
            <Mascot agent="proof" mood="thinking" size={110} still={still} />
            <Mascot agent="rise" mood="idle" size={110} still={still} />
          </div>
          <p className="relative text-[13px] text-white/60">Scout finds roles. Proof checks GitHub. Rise writes the CV. Captain tracks each application.</p>
        </div>
        <div className="flex flex-col px-6 py-6 sm:px-10">
          <div className="flex items-center justify-between">
            <Logo />
            <Link href="/" className="inline-flex items-center gap-1.5 text-[13px] text-subtle transition hover:text-ink"><ArrowLeft className="size-4" /> Back</Link>
          </div>
          <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-6">
            <h1 className="text-[28px] font-semibold tracking-[-0.04em] text-ink">{mode === "signup" ? "Create your profile" : "Welcome back"}</h1>
            <p className="mt-1 text-[13px] text-subtle">This is a demo. Judges can use the buttons below, or sign up themselves.</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <HiringDemoLink className="rounded-xl border border-line px-3 py-2.5 text-center text-[13px] font-medium transition hover:border-ink/30 hover:shadow-soft">I&apos;m hiring</HiringDemoLink>
              <span className="rounded-xl bg-ink px-3 py-2.5 text-center text-[13px] font-medium text-white">I&apos;m looking for a job</span>
            </div>
            <form className="mt-5 space-y-3" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
              {mode === "signup" && (
                <label className="block text-[12.5px] font-medium text-ink-2">Name
                  <input value={name} onChange={(e) => setName(e.target.value)} required className="mt-1 h-10 w-full border-b border-line bg-transparent text-[14px] outline-none transition focus:border-ink" />
                </label>
              )}
              <label className="block text-[12.5px] font-medium text-ink-2">Email
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="mt-1 h-10 w-full border-b border-line bg-transparent text-[14px] outline-none transition focus:border-ink" />
              </label>
              <label className="block text-[12.5px] font-medium text-ink-2">Password
                <span className="mt-1 flex h-10 items-center border-b border-line focus-within:border-ink">
                  <input type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} className="h-full w-full bg-transparent text-[14px] outline-none" />
                  <button type="button" aria-label={show ? "Hide password" : "Show password"} className="text-subtle" onClick={() => setShow((v) => !v)}>{show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</button>
                </span>
              </label>
              <label className="flex items-center gap-2 text-[13px] text-ink-2">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> Remember me
              </label>
              {error && <p className="text-[13px] text-bad">{error}</p>}
              <button className={`${btn.primary} w-full`} type="submit">{mode === "signup" ? "Sign up" : "Log in"}</button>
            </form>
            <button type="button" className="mt-3 text-[13px] text-subtle hover:text-ink" onClick={() => setMode(mode === "signup" ? "login" : "signup")}>
              {mode === "signup" ? "I already have an account" : "Create an account"}
            </button>
            <div className="mt-4 grid gap-2">
              <button type="button" className={btn.secondary} onClick={() => void demoStudent()}>Try demo as student</button>
              <Link href="/app" className={`${btn.secondary} w-full`} onClick={() => { document.cookie = "rc_role=; path=/; max-age=0"; }}>Try demo as hiring team</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
