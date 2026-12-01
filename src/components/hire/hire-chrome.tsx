"use client";

import { useEffect } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { btn } from "@/components/app/btn";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { dismissNudge, dismissPreview, pullInbox } from "@/lib/hire/closing";
import { useHire, useHydrated } from "@/hooks/use-hire";
import { isLiveApi } from "@/lib/api";

/** What-next popup and the in-app email preview. Shared by every app page. */
export function HireChrome() {
  const ready = useHydrated();
  const s = useHire();

  useEffect(() => {
    if (!isLiveApi()) return;
    void pullInbox();
    const id = window.setInterval(() => void pullInbox(), 8000);
    return () => window.clearInterval(id);
  }, []);

  if (!ready) return null;
  const nudge = s.nudge;
  const preview = s.preview;

  return (
    <>
      {nudge && (
        <div className="fixed bottom-4 left-1/2 z-40 w-[min(440px,calc(100%-2rem))] -translate-x-1/2 rounded-2xl border border-line bg-white p-3 shadow-float" data-testid="what-next">
          <div className="flex items-start gap-3">
            <p className="min-w-0 flex-1 text-[13px] leading-snug text-ink">
              <span className="font-semibold">What next. </span>
              {nudge.text}
            </p>
            <button type="button" className="grid size-7 place-items-center rounded-lg text-subtle hover:bg-cream" aria-label="Dismiss" onClick={dismissNudge}>
              <X className="size-3.5" />
            </button>
          </div>
          <Link href={nudge.href} onClick={dismissNudge} className={`${btn.primary} ${btn.sm} mt-2`}>
            Open
          </Link>
        </div>
      )}
      <Dialog open={!!preview?.length} onOpenChange={(v) => !v && dismissPreview()}>
        <DialogContent className="max-h-[80vh] max-w-lg! overflow-y-auto rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight">Email preview</DialogTitle>
            <DialogDescription>
              {preview?.some((p) => p.sent) ? "Resend accepted this message." : "No Resend key is set, so nothing was emailed. The link below still works."}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3" data-testid="email-preview">
            {preview?.map((p) => (
              <article key={(p.token || "") + p.subject} className="rounded-2xl border border-line bg-cream/50 p-3">
                <p className="text-[12px] text-subtle">
                  To {p.to} · {p.sent ? "Sent" : "Not sent"}
                </p>
                <p className="mt-1 text-[13.5px] font-semibold text-ink">{p.subject}</p>
                <pre className="mt-2 whitespace-pre-wrap font-sans text-[12.5px] leading-relaxed text-ink-2">{p.body}</pre>
              </article>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
