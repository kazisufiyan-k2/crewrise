"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Menu, Search, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import { Tip } from "@/components/common/tip";
import { useSidebar } from "@/hooks/use-sidebar";
import { CommandPalette } from "./command-palette";
import { TITLES } from "./nav";
import { useHire, useHydrated } from "@/hooks/use-hire";
import { needsOwner, nextAction } from "@/lib/hire/store";
import { clockText } from "@/lib/hire/clock";
import { apiReachable } from "@/lib/api";

export function Topbar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  // Same value on server and first client render; the health probe settles it after mount.
  const [live, setLive] = useState(Boolean(process.env.NEXT_PUBLIC_API_URL));
  useEffect(() => {
    let alive = true;
    void apiReachable().then((ok) => {
      if (alive) setLive(ok);
    });
    return () => {
      alive = false;
    };
  }, []);
  const { setMobileOpen } = useSidebar();
  const title = TITLES.find((t) => t.test(path))?.title ?? "RiseCrew";
  const s = useHire();
  const ready = useHydrated();
  const waiting = ready ? needsOwner(s) : [];

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-background/80 px-4 backdrop-blur-xl sm:px-6">
      <Tip label="Open navigation" side="bottom">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="grid size-9 place-items-center rounded-xl border border-line bg-white lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="size-4" />
        </button>
      </Tip>

      <nav className="flex min-w-0 items-center gap-1.5 text-[13.5px]" aria-label="Breadcrumb">
        <Link href="/app" className="hidden text-subtle hover:text-ink sm:inline">
          {ready ? s.company.name : "Demo Co."}
        </Link>
        <ChevronRight className="hidden size-3.5 text-subtle/60 sm:block" />
        <span className="truncate font-semibold text-ink">{title}</span>
      </nav>

      <div className="ml-auto flex items-center gap-2">
        <button
          onClick={() => setOpen(true)}
          className="hidden h-9 w-64 items-center gap-2 rounded-xl border border-line bg-white px-3 text-[13px] text-subtle shadow-soft transition hover:border-ink/15 md:flex"
        >
          <Search className="size-3.5" />
          Search or jump to
          <kbd className="ml-auto rounded-md border border-line bg-cream px-1.5 font-mono text-[11px] text-ink-2">⌘K</kbd>
        </button>
        <Tip label="Search" side="bottom">
          <button onClick={() => setOpen(true)} className="grid size-9 place-items-center rounded-xl border border-line bg-white md:hidden" aria-label="Search">
            <Search className="size-4" />
          </button>
        </Tip>
        <Popover>
          <Tip label="Needs you" side="bottom">
            <PopoverTrigger className="relative grid size-9 place-items-center rounded-xl border border-line bg-white shadow-soft transition hover:border-ink/15" aria-label="Notifications">
              <Bell className="size-4" />
              {(waiting.length > 0 || (ready && s.notices.length > 0)) && <span className="absolute right-2 top-2 size-2 rounded-full bg-brand ring-2 ring-white" />}
            </PopoverTrigger>
          </Tip>
          <PopoverContent align="end" className="w-80 rounded-2xl p-2 shadow-float">
            <p className="px-2 py-1.5 text-[12px] font-semibold uppercase tracking-[0.12em] text-subtle">Needs you</p>
            {waiting.length === 0 && s.notices.length === 0 && <p className="px-2 pb-2 text-[13px] text-subtle">Nothing is waiting for you.</p>}
            {s.notices.slice(0, 5).map((n) => (
              <Link key={n.id} href={n.href || "/app/board"} className="block rounded-xl p-2 hover:bg-cream">
                <span className="block text-[13px] font-semibold text-ink">{n.title}</span>
                <span className="block text-[12px] text-subtle">{n.body} · {clockText(n.at)}</span>
              </Link>
            ))}
            {waiting.map((r) => (
              <Link key={r.id} href={nextAction(r).href} className="flex gap-3 rounded-xl p-2 hover:bg-cream">
                <AgentAvatar agent="captain" size="sm" />
                <span className="text-[13px] leading-snug text-ink-2">
                  <b className="font-semibold text-ink">{nextAction(r).label}</b> · {r.title}
                </span>
              </Link>
            ))}
          </PopoverContent>
        </Popover>
        <span className="hidden h-9 items-center rounded-xl bg-brand-soft px-3 text-[12px] font-semibold text-brand sm:inline-flex">{live ? "Live agents" : "Demo mode"}</span>
      </div>
      <CommandPalette open={open} setOpen={setOpen} />
    </header>
  );
}
