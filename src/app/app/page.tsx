"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUp, Paperclip, ShieldCheck, Sparkles, X } from "lucide-react";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Mascot } from "@/components/crew/mascot";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import { Card } from "@/components/app/page-header";
import { Pill } from "@/components/common/status";
import { Skeleton } from "@/components/ui/skeleton";
import { btn } from "@/components/app/btn";
import { ChipPicker } from "@/components/hire/pickers";
import { RunSheet } from "@/components/hire/run-sheet";
import { Ago } from "@/components/hire/ago";
import { useHire, useHydrated } from "@/hooks/use-hire";
import { FLOW, activeRun, createRun, needsOwner, nextAction, runStatus, stepHref, stepIndex } from "@/lib/hire/store";
import { LOCATIONS, PAY_OPTIONS, ROLE_TEMPLATES, templateById } from "@/lib/hire/templates";
import { cn } from "@/lib/utils";

const CARD_TITLE: Record<string, string> = {
  "ai-blr": "Hire an AI engineer",
  "fe-remote": "Hire a frontend developer",
  "design-mum": "Hire a UI/UX designer",
  "mkt-del": "Hire a digital marketer",
  "acc-surat": "Hire an accountant",
};

export default function AppHome() {
  return (
    <Suspense fallback={null}>
      <Home />
    </Suspense>
  );
}

function Home() {
  const router = useRouter();
  const params = useSearchParams();
  const s = useHire();
  const ready = useHydrated();
  const [value, setValue] = useState("");
  const [templateId, setTemplateId] = useState<string | null>(null);
  const [location, setLocation] = useState(LOCATIONS[0]);
  const [pay, setPay] = useState(PAY_OPTIONS[0]);
  const [busy, setBusy] = useState(false);
  const [file, setFile] = useState<string | null>(null);
  const [jdText, setJdText] = useState("");
  const [sheet, setSheet] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const busyRef = useRef(false);
  const textRef = useRef<HTMLTextAreaElement>(null);

  const applyTemplate = (id: string) => {
    const t = templateById(id);
    if (!t) return;
    setTemplateId(t.id);
    setLocation(t.location);
    setPay(t.pay);
    setValue((v) => (!v.trim() || ROLE_TEMPLATES.some((x) => x.prompt === v) ? t.prompt : v));
    requestAnimationFrame(() => textRef.current?.focus());
  };

  const fromQuery = params.get("template");
  useEffect(() => {
    // Opening a role from the Openings page pre-fills the request once.
    if (fromQuery && templateById(fromQuery)) {
      const t = setTimeout(() => applyTemplate(fromQuery), 0);
      return () => clearTimeout(t);
    }
  }, [fromQuery]);

  const submit = async () => {
    if (busyRef.current) return; // Enter or a double click while Captain is still planning
    const typed = value.trim();
    // The attached JD is read in the browser and sent with the request (kept short for the planner).
    const jd = jdText.trim().slice(0, 1400);
    const request = jd ? (typed ? `${typed}\n\nJob description:\n${jd}` : jd) : typed;
    if (!request) {
      toast("Describe the role you want to hire", { description: "Or pick a role template to start from." });
      textRef.current?.focus();
      return;
    }
    busyRef.current = true;
    setBusy(true);
    try {
      const id = await createRun({ request, templateId, location, pay });
      router.push(`/app/workspace/${id}`);
    } catch (err) {
      toast.error("Could not start this hire", { description: err instanceof Error ? err.message : "Please try again in a moment." });
      busyRef.current = false;
      setBusy(false);
    }
  };

  const runs = useMemo(() => [...s.runs].sort((a, b) => b.createdAt - a.createdAt), [s.runs]);
  const current = activeRun(s);
  const waiting = needsOwner(s);
  const inFlight = current && current.phase !== "done" ? current : undefined;

  return (
    <div className="flex min-h-[calc(100dvh-4rem)]">
      <div className="relative flex min-w-0 flex-1 flex-col items-center px-4 pb-16 pt-10 sm:px-8 sm:pt-14">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(60%_60%_at_50%_0%,rgba(233,220,200,0.16),transparent)]" />
        <div className="relative w-full max-w-[720px]">
          <div className="flex items-end justify-center gap-1">
            {(["scout", "captain", "proof"] as const).map((a, i) => (
              <motion.div key={a} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i, duration: 0.5 }}>
                <Mascot agent={a} mood="idle" size={a === "captain" ? 86 : 72} shadow={false} />
              </motion.div>
            ))}
          </div>
          <h1 className="mt-5 text-center text-[30px] font-semibold tracking-[-0.045em] text-ink sm:text-[40px]">
            Who do you want to <span className="font-serif font-normal italic text-subtle">hire</span> today?
          </h1>
          <p className="mt-2 text-center text-[14.5px] text-subtle">Describe the role in your own words. Captain plans it and asks you before anything goes out.</p>

          {ready && inFlight && (
            <Link
              href={stepHref(inFlight, stepIndex(inFlight))}
              className="mt-6 flex items-center gap-3 rounded-2xl border border-line bg-white p-3 pl-4 shadow-soft transition hover:border-ink/15"
              data-testid="continue-hire"
            >
              <AgentAvatar agent="captain" size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-semibold text-ink">{inFlight.title}</span>
                <span className="block text-[12px] text-subtle">
                  Step {stepIndex(inFlight) + 1} of 6 · {FLOW[stepIndex(inFlight)].label} · {nextAction(inFlight).label}
                </span>
              </span>
              <span className={cn(btn.secondary, btn.sm)}>
                Continue <ArrowRight className="size-3.5" />
              </span>
            </Link>
          )}

          <motion.form
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.45 }}
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
            className="mt-7 rounded-[28px] border border-line bg-white shadow-float focus-within:border-brand/40 focus-within:ring-4 focus-within:ring-brand/8"
          >
            <div className="flex items-center gap-2 px-5 pt-4 text-[12px] text-subtle">
              <AgentAvatar agent="captain" size="xs" />
              <span>
                <b className="font-semibold text-ink-2">Captain</b> · Manager Agent will plan this
              </span>
            </div>
            <textarea
              ref={textRef}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit();
                }
              }}
              rows={3}
              placeholder="Who do you need and what must they be good at? For example: an AI engineer who has shipped RAG features with Python and PyTorch."
              className="block w-full resize-none bg-transparent px-5 pb-4 pt-3 text-[15.5px] leading-relaxed text-ink outline-none placeholder:text-subtle/60"
              aria-label="Describe the hire"
              data-testid="request-input"
            />
            <div className="flex flex-wrap items-center gap-2 border-t border-line/70 px-3 py-3">
              <input
                ref={fileRef}
                type="file"
                className="hidden"
                accept=".pdf,.doc,.docx,.txt"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  setFile(f.name);
                  setJdText("");
                  import("@/lib/student/parse-file")
                    .then(({ readResumeFile }) => readResumeFile(f))
                    .then((text) => {
                      if (!text.trim()) throw new Error("No text found in this file");
                      setJdText(text);
                      toast.success("JD attached", { description: "Captain will read it with your request." });
                    })
                    .catch(() => {
                      setFile(null);
                      toast.error("Could not read this JD", { description: "Try a PDF, DOCX or TXT file with selectable text." });
                    });
                }}
              />
              {file ? (
                <span className="inline-flex h-8 items-center gap-1.5 rounded-full border border-ink/15 bg-cream pl-3 pr-1 text-[12.5px] font-medium text-ink">
                  <Paperclip className="size-3.5 text-subtle" /> <span className="max-w-32 truncate">{file}</span>
                  <button type="button" onClick={() => {
                      setFile(null);
                      setJdText("");
                    }}
                    aria-label="Remove attachment" className="grid size-6 place-items-center rounded-full hover:bg-white">
                    <X className="size-3" />
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line px-3 text-[12.5px] font-medium text-ink-2 transition hover:bg-cream">
                  <Paperclip className="size-3.5 text-subtle" /> Attach JD
                </button>
              )}
              <ChipPicker
                icon="template"
                label="Role template"
                heading="Start from a role"
                placeholder="Role template"
                value={templateId}
                testId="pick-template"
                options={ROLE_TEMPLATES.map((t) => ({ value: t.id, label: t.label, hint: `${t.location} · ${t.pay}` }))}
                onChange={applyTemplate}
              />
              <ChipPicker icon="location" label="Location" heading="Where they work" placeholder="Location" value={location} testId="pick-location" options={LOCATIONS.map((l) => ({ value: l, label: l }))} onChange={setLocation} />
              <ChipPicker icon="pay" label="Pay" heading="Pay range" placeholder="Pay" value={pay} testId="pick-pay" options={PAY_OPTIONS.map((p) => ({ value: p, label: p }))} onChange={setPay} />
              <button
                type="submit"
                disabled={busy}
                aria-label="Start hiring"
                data-testid="request-send"
                className={cn("ml-auto inline-flex h-10 items-center gap-2 rounded-full bg-ink pl-4 pr-3 text-[13.5px] font-medium text-white transition hover:bg-ink-2 disabled:opacity-60", !value.trim() && !jdText && "opacity-80")}
              >
                {busy ? "Captain is planning" : "Start"}
                <span className="grid size-6 place-items-center rounded-full bg-white/15">
                  {busy ? <span className="size-2 animate-pulse rounded-full bg-white" /> : <ArrowUp className="size-3.5" />}
                </span>
              </button>
            </div>
          </motion.form>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[12px] text-subtle">
            <ShieldCheck className="size-3.5" /> Nothing is sent to candidates until you approve.
          </p>

          <div className="mt-10">
            <p className="mb-3 text-[12px] font-semibold uppercase tracking-[0.14em] text-subtle">Start from a role</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {ROLE_TEMPLATES.slice(0, 4).map((t, i) => (
                <motion.button
                  key={t.id}
                  type="button"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + i * 0.05 }}
                  onClick={() => applyTemplate(t.id)}
                  className={cn("group flex items-start gap-3 rounded-2xl border bg-white p-4 text-left shadow-soft transition hover:shadow-float", templateId === t.id ? "border-ink/25" : "border-line")}
                >
                  <AgentAvatar agent="scout" size="md" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between text-[14px] font-semibold text-ink">
                      {CARD_TITLE[t.id] ?? `Hire: ${t.label}`}
                      <ArrowRight className="size-4 text-subtle opacity-0 transition group-hover:opacity-100" />
                    </span>
                    <span className="mt-0.5 block text-[12.5px] leading-snug text-subtle">
                      {t.location} · {t.pay}
                    </span>
                  </span>
                </motion.button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <aside className="hidden w-[320px] shrink-0 border-l border-line bg-white p-5 xl:block">
        <div className="flex items-center justify-between">
          <h2 className="text-[14px] font-semibold text-ink">Recent runs</h2>
          <Link href="/app/office#runs" className="text-[12px] font-medium text-subtle hover:text-ink">
            View all
          </Link>
        </div>
        <ul className="mt-4 space-y-2" data-testid="recent-runs">
          {!ready &&
            Array.from({ length: 3 }).map((_, i) => (
              <li key={i} className="rounded-2xl border border-line bg-white p-3">
                <Skeleton className="h-3.5 w-3/4" />
                <Skeleton className="mt-2 h-3 w-1/2" />
              </li>
            ))}
          {ready &&
            runs.slice(0, 5).map((r) => {
              const st = runStatus(r);
              return (
                <li key={r.id}>
                  <button type="button" onClick={() => setSheet(r.id)} className="flex w-full gap-3 rounded-2xl border border-line bg-white p-3 text-left shadow-soft transition hover:border-ink/15">
                    <AgentAvatar agent={r.seed ? (r.id === "acc-surat" ? "captain" : "proof") : "captain"} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold text-ink">{r.title}</span>
                      <span className="mt-1 flex items-center gap-2">
                        <Pill tone={st.tone} dot>
                          {st.label}
                        </Pill>
                        <Ago at={r.createdAt} className="text-[11.5px] text-subtle" />
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
        </ul>

        <Card className="mt-6 overflow-hidden">
          <div className="bg-gradient-to-br from-captain to-[#3a4690] p-4 text-white">
            <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-white/70">
              <Sparkles className="size-3.5" /> Today
            </div>
            <p className="mt-2 text-[15px] font-semibold leading-snug">
              {!ready ? " " : waiting.length ? `${waiting.length} step${waiting.length === 1 ? " is" : "s are"} waiting for you` : "Nothing is waiting for you"}
            </p>
          </div>
          <div className="space-y-2.5 p-4 text-[13px] text-ink-2">
            {[
              { k: "Open roles", v: "5 active" },
              { k: "Runs in progress", v: ready ? String(s.runs.filter((r) => !r.seed && r.phase !== "done").length) : "–" },
              { k: "Runs finished", v: ready ? String(s.runs.filter((r) => r.phase === "done").length) : "–" },
            ].map((x) => (
              <div key={x.k} className="flex justify-between">
                <span className="text-subtle">{x.k}</span>
                <span className="font-semibold text-ink">{x.v}</span>
              </div>
            ))}
            {ready && waiting[0] && (
              <Link href={stepHref(waiting[0], stepIndex(waiting[0]))} className="mt-2 flex h-9 items-center justify-center rounded-full bg-ink text-[13px] font-medium text-white">
                {nextAction(waiting[0]).label}
              </Link>
            )}
          </div>
        </Card>
      </aside>
      <RunSheet runId={sheet} onOpenChange={(o) => !o && setSheet(null)} />
    </div>
  );
}
