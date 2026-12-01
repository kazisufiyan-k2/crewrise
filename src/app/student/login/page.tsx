"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { btn } from "@/components/app/btn";
import { Input } from "@/components/ui/input";
import { login, signup } from "@/lib/student-portal/client";
import { isLiveApi } from "@/lib/api";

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
    <div data-testid="student-signup">
      <h1 className="text-xl font-semibold tracking-tight">{mode === "signup" ? "Create your profile" : "Log in"}</h1>
      <p className="mt-1 text-[13px] text-subtle">Students only. Hiring tools stay on the other side.</p>
      <form
        className="mt-4 space-y-3 rounded-2xl border border-line bg-white p-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        {mode === "signup" && <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" required className="h-9 rounded-xl" />}
        <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" required className="h-9 rounded-xl" />
        <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password (8+ characters)" required minLength={8} className="h-9 rounded-xl" />
        {error && <p className="text-[13px] text-bad">{error}</p>}
        <button className={btn.primary} type="submit">{mode === "signup" ? "Sign up" : "Log in"}</button>
        <button type="button" className={btn.ghost} onClick={() => setMode(mode === "signup" ? "login" : "signup")}>
          {mode === "signup" ? "I already have an account" : "Create an account"}
        </button>
      </form>
      {!isLiveApi() && (
        <button
          type="button"
          className={`${btn.secondary} mt-3`}
          onClick={() => {
            void login("aarav.shah@example.com", "demo1234").then(() => router.push("/student"));
          }}
        >
          Continue as Aarav Shah (demo)
        </button>
      )}
    </div>
  );
}
