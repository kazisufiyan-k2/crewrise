"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell, Briefcase, ChevronsUpDown, ClipboardList, FileText, LogOut, UserRound } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Logo } from "@/components/brand/logo";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import type { AgentId } from "@/lib/types";
import { getProfile, liveNotices, logout, signedIn } from "@/lib/student-portal/client";
import { cn } from "@/lib/utils";

const LINKS: { href: string; label: string; icon: typeof Briefcase; agent?: AgentId; match: (p: string) => boolean }[] = [
  { href: "/student", label: "Roles", icon: Briefcase, agent: "scout", match: (p) => p === "/student" },
  { href: "/student/cv", label: "CV & Match", icon: FileText, agent: "rise", match: (p) => p.startsWith("/student/cv") },
  { href: "/student/applications", label: "Applications", icon: ClipboardList, agent: "captain", match: (p) => p.startsWith("/student/applications") },
  { href: "/student/profile", label: "Profile", icon: UserRound, agent: "proof", match: (p) => p.startsWith("/student/profile") },
  { href: "/student/notifications", label: "Notifications", icon: Bell, match: (p) => p.startsWith("/student/notifications") },
];

const SEEN = "risecrew-note-seen";

export function seenNoteIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(SEEN) || "[]") as string[];
  } catch {
    return [];
  }
}

export function markNotesSeen(ids: string[]) {
  const next = [...new Set([...seenNoteIds(), ...ids])];
  localStorage.setItem(SEEN, JSON.stringify(next));
  window.dispatchEvent(new Event("rc-notes"));
}

export function StudentShell({ authed, children }: { authed: boolean; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [name, setName] = useState("");
  const [headline, setHeadline] = useState("");
  const [open, setOpen] = useState(false);
  const [score, setScore] = useState<number | null>(null);
  const [unread, setUnread] = useState(0);
  const on = authed || (typeof document !== "undefined" && /(?:^|; )rc_role=student(?:;|$)/.test(document.cookie));

  useEffect(() => {
    if (!on && !signedIn()) return;
    const pull = () =>
      getProfile().then((p) => {
        setName(p.name);
        setHeadline(p.headline || p.targets?.[0] || "");
        setOpen(Boolean(p.openToWork));
        setScore(p.strength?.score ?? null);
      }).catch(() => {});
    pull();
    window.addEventListener("rc-profile", pull);
    return () => window.removeEventListener("rc-profile", pull);
  }, [on, path]);

  useEffect(() => {
    if (!on) return;
    const count = () => {
      liveNotices()
        .then((rows) => {
          const seen = new Set(seenNoteIds());
          setUnread(rows.filter((n) => !seen.has(n.id)).length);
        })
        .catch(() => {});
    };
    count();
    window.addEventListener("rc-notes", count);
    return () => window.removeEventListener("rc-notes", count);
  }, [on, path]);

  if (path.startsWith("/student/login")) return <>{children}</>;

  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("") || "ST";

  const signOut = () => {
    logout();
    router.push("/student/login");
  };

  const item = (l: (typeof LINKS)[number], compact = false) => {
    const active = l.match(path);
    return (
      <Link
        key={l.href}
        href={l.href}
        className={cn(
          "group relative flex h-9 items-center gap-2.5 rounded-xl text-[13.5px] font-medium transition-colors",
          compact ? "shrink-0 px-3" : "px-2.5",
          active ? "border-l-2 border-rise bg-rise-soft text-ink" : "border-l-2 border-transparent text-subtle hover:-translate-y-px hover:bg-white hover:text-ink",
        )}
      >
        {l.agent ? <AgentAvatar agent={l.agent} size="xs" className="transition group-hover:-translate-y-px" /> : <l.icon className="size-4" strokeWidth={active ? 2.2 : 1.8} />}
        <span>{l.label}</span>
        {l.href === "/student/notifications" && unread > 0 && (
          <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-rise px-1.5 text-[10.5px] font-bold text-white">{unread}</span>
        )}
      </Link>
    );
  };

  return (
    <div className="app-shell flex min-h-dvh bg-background">
      <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 flex-col border-r border-line bg-cream-2 lg:flex">
        <div className="flex h-16 items-center px-4">
          <Logo href="/student" />
        </div>
        <div className="px-3">
          <ProfileMenu name={name} headline={headline} open={open} initials={initials} score={score} onLogout={signOut} onProfile={() => router.push("/student/profile")} />
        </div>
        <nav className="mt-5 px-3" aria-label="Student">
          <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle/80">Workspace</p>
          <ul className="space-y-0.5">{LINKS.map((l) => <li key={l.href}>{item(l)}</li>)}</ul>
        </nav>
        <div className="mt-auto p-3">
          <button
            type="button"
            className="flex h-9 w-full items-center gap-2.5 rounded-xl px-2.5 text-[13.5px] font-medium text-subtle transition hover:bg-white hover:text-ink"
            onClick={signOut}
          >
            <LogOut className="size-4" /> Log out
          </button>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-20 border-b border-line bg-background/90 backdrop-blur lg:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <Logo href="/student" />
            <ProfileMenu compact name={name} headline={headline} open={open} initials={initials} score={score} onLogout={signOut} onProfile={() => router.push("/student/profile")} />
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-2" aria-label="Student">
            {LINKS.map((l) => item(l, true))}
          </nav>
        </div>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 md:px-8 md:py-6">{children}</main>
      </div>
    </div>
  );
}

function Avatar({ initials, size = "md" }: { initials: string; size?: "sm" | "md" }) {
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-rise to-[#13865c] font-semibold text-white ring-2 ring-white", size === "sm" ? "size-8 text-[11px]" : "size-10 text-[13px]")}>
      {initials}
    </span>
  );
}

function ProfileMenu({
  name,
  headline,
  open,
  initials,
  score,
  compact,
  onLogout,
  onProfile,
}: {
  name: string;
  headline: string;
  open: boolean;
  initials: string;
  score: number | null;
  compact?: boolean;
  onLogout: () => void;
  onProfile: () => void;
}) {
  const short = headline.split(/[·|,]/)[0]?.trim() || headline;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Profile menu"
        data-testid="profile-chip"
        className={cn(
          "outline-none",
          compact ? "rounded-full" : "w-full rounded-2xl border border-line bg-white p-2.5 text-left shadow-soft transition hover:border-rise/40",
        )}
      >
        {compact ? (
          <Avatar initials={initials} size="sm" />
        ) : (
          <span className="block">
            <span className="flex items-center gap-2.5">
              <span className="relative">
                <Avatar initials={initials} />
                {open && <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full bg-rise ring-2 ring-white" title="Open to work" />}
              </span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block truncate text-[13.5px] font-semibold text-ink">{name || "Your profile"}</span>
                <span className="mt-0.5 block truncate text-[11.5px] text-subtle">{short || "Add a headline"}</span>
              </span>
              <ChevronsUpDown className="size-4 shrink-0 text-subtle" />
            </span>
            {score !== null && (
              <span className="mt-2.5 block">
                <span className="flex items-center justify-between text-[11px] text-subtle">
                  <span>Profile strength</span>
                  <span className="font-semibold text-ink">{score}%</span>
                </span>
                <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-ink/[0.07]">
                  <span className={cn("block h-full rounded-full", score >= 80 ? "bg-rise" : score >= 50 ? "bg-warn" : "bg-bad")} style={{ width: `${score}%` }} />
                </span>
              </span>
            )}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align={compact ? "end" : "start"} sideOffset={6} className="w-60! rounded-2xl p-1.5 shadow-float">
        <div className="flex items-center gap-2.5 px-2 py-2">
          <Avatar initials={initials} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-ink">{name || "Student"}</p>
            <p className="truncate text-[11.5px] text-subtle">{open ? "Open to work" : "Not looking right now"}</p>
          </div>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="rounded-xl py-2 text-[13px]" onClick={onProfile}>
          <UserRound className="size-4" /> View and edit profile
        </DropdownMenuItem>
        <DropdownMenuItem className="rounded-xl py-2 text-[13px] text-bad" onClick={onLogout}>
          <LogOut className="size-4" /> Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
