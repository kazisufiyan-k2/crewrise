"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Bell, CheckCheck, ChevronRight, ClipboardCheck, PartyPopper, Send, Star, XCircle } from "lucide-react";
import { markNotesSeen, seenNoteIds } from "@/components/student/shell";
import { ctaClass, timeAgo } from "@/components/student/ui";
import { cn } from "@/lib/utils";
import { liveNotices, signedIn, type Notice } from "@/lib/student-portal/client";

function iconFor(text: string) {
  const t = text.toLowerCase();
  if (/offer|joined|hired/.test(t)) return { Icon: PartyPopper, cls: "bg-rise-soft text-[#13865c]" };
  if (/task|test/.test(t) && !/score|review/.test(t)) return { Icon: ClipboardCheck, cls: "bg-proof-soft text-[#c25f08]" };
  if (/reject|withdr|not selected/.test(t)) return { Icon: XCircle, cls: "bg-bad/10 text-bad" };
  if (/applied|application sent/.test(t)) return { Icon: Send, cls: "bg-ink/5 text-ink-2" };
  if (/score|reviewed|proof/.test(t)) return { Icon: Star, cls: "bg-proof-soft text-[#c25f08]" };
  return { Icon: Bell, cls: "bg-rise-soft text-[#13865c]" };
}

export default function NotificationsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<Notice[] | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  useEffect(() => {
    if (!signedIn()) {
      router.replace("/student/login");
      return;
    }
    liveNotices()
      .then((list) => {
        setSeen(seenNoteIds());
        setRows([...list].sort((a, b) => Date.parse(b.at || "") - Date.parse(a.at || "")));
      })
      .catch(() => setRows([]));
  }, [router]);

  const unread = (rows || []).filter((r) => !seen.includes(r.id));
  const shown = filter === "unread" ? unread : rows || [];
  const read = (ids: string[]) => {
    markNotesSeen(ids);
    setSeen((s) => [...new Set([...s, ...ids])]);
  };

  return (
    <div className="space-y-4" data-testid="student-notifications">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.03em] text-ink">Notifications</h1>
          <p className="mt-1 text-[14px] text-subtle">Updates when a hiring team moves your application.</p>
        </div>
        {unread.length > 0 && (
          <button type="button" className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-white px-4 text-[13px] font-medium text-ink shadow-soft transition hover:border-rise/40" onClick={() => read(unread.map((r) => r.id))}>
            <CheckCheck className="size-4 text-rise" /> Mark all as read
          </button>
        )}
      </div>
      <div className="inline-flex rounded-full border border-line bg-white p-0.5 text-[12.5px] font-medium">
        {(["all", "unread"] as const).map((t) => (
          <button key={t} type="button" onClick={() => setFilter(t)} className={cn("h-8 rounded-full px-3.5 capitalize transition", filter === t ? "bg-ink text-white" : "text-subtle hover:text-ink")}>
            {t === "all" ? `All (${rows?.length ?? 0})` : `Unread (${unread.length})`}
          </button>
        ))}
      </div>
      {rows === null ? (
        <div className="h-48 animate-pulse rounded-2xl bg-ink/[0.05]" />
      ) : shown.length > 0 ? (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white shadow-soft">
          {shown.map((n) => {
            const isNew = !seen.includes(n.id);
            const { Icon, cls } = iconFor(n.text);
            const body = (
              <>
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", cls)}><Icon className="size-4" /></span>
                <span className="min-w-0 flex-1">
                  <span className={cn("block text-[13.5px] leading-snug", isNew ? "font-semibold text-ink" : "text-ink-2")}>{n.text}</span>
                  {n.at && <span className="mt-0.5 block text-[11.5px] text-subtle">{timeAgo(n.at)}</span>}
                </span>
                {isNew && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-rise" aria-label="Unread" />}
                {n.href && <ChevronRight className="mt-1 size-4 shrink-0 text-subtle" />}
              </>
            );
            return (
              <li key={n.id} className={cn(isNew && "bg-rise-soft/30")}>
                {n.href ? (
                  <Link href={n.href} onClick={() => read([n.id])} className="flex items-start gap-3 px-5 py-3.5 transition hover:bg-cream-2/60">{body}</Link>
                ) : (
                  <button type="button" onClick={() => read([n.id])} className="flex w-full items-start gap-3 px-5 py-3.5 text-left transition hover:bg-cream-2/60">{body}</button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rounded-2xl border border-line bg-white px-6 py-10 text-center shadow-soft">
          <Bell className="mx-auto size-6 text-subtle" />
          <p className="mt-2 text-[15px] font-semibold text-ink">{filter === "unread" ? "You're all caught up" : "No updates yet"}</p>
          <p className="mt-1 text-[13px] text-subtle">When a company moves your application, it shows up here.</p>
          {filter === "all" && <Link href="/student#roles" className={`${ctaClass} mt-4`}>Browse jobs</Link>}
        </div>
      )}
    </div>
  );
}
