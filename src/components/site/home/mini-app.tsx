import {
  Building2,
  FileCheck2,
  FolderOpen,
  Home,
  KanbanSquare,
  MessagesSquare,
  Search,
} from "lucide-react";
import { PersonAvatar } from "@/components/common/person-avatar";
import { MatchPill } from "@/components/common/match-ring";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";

/** Labelled demo people already used on the Hiring Board. Scores are from the demo fixtures. */
const NAV: { label: string; Icon: typeof Home; active?: boolean }[] = [
  { label: "Home", Icon: Home },
  { label: "Openings", Icon: FolderOpen },
  { label: "Hiring workspace", Icon: MessagesSquare },
  { label: "Work test", Icon: FileCheck2 },
  { label: "Hiring Board", Icon: KanbanSquare, active: true },
  { label: "AI Office", Icon: Building2 },
];

const CREW = [
  { id: "captain" as const, name: "Captain", status: "Idle" },
  { id: "scout" as const, name: "Scout", status: "Idle" },
  { id: "proof" as const, name: "Proof", status: "Idle" },
  { id: "rise" as const, name: "Rise", status: "Idle" },
];

const COLUMNS = [
  {
    id: "sourced",
    title: "Sourced",
    hint: "Scout adds people it finds",
    color: "#9a948a",
    cards: [
      { name: "Dev Malhotra", initials: "DM", hue: 200, match: 76, city: "Pune", badge: "Sourced", source: "Crustdata" },
      { name: "Nisha Verma", initials: "NV", hue: 160, match: 80, city: "Bengaluru", badge: "Claim verified", source: "Crustdata" },
    ],
  },
  {
    id: "test-sent",
    title: "Test sent",
    hint: "The work test email is out",
    color: "#d98a07",
    cards: [
      { name: "Kabir Sen", initials: "KS", hue: 30, match: 86, city: "Hyderabad", badge: "Test pending", source: "Crustdata" },
      { name: "Samir Khan", initials: "SK", hue: 210, match: 85, city: "Delhi", badge: "Test pending", source: "Resume" },
    ],
  },
  {
    id: "ai-reviewed",
    title: "AI reviewed",
    hint: "Proof scored the submission",
    color: "#16a36a",
    cards: [
      { name: "Ananya Rao", initials: "AR", hue: 262, match: 94, city: "Bengaluru", badge: "Test passed", source: "Crustdata" },
      { name: "Riya Kapoor", initials: "RK", hue: 330, match: 93, city: "Remote", badge: "Test passed", source: "Crustdata" },
    ],
  },
  {
    id: "technical",
    title: "Technical round",
    hint: "Schedule, then mark pass or fail",
    color: "#4338ca",
    cards: [{ name: "Leela Nair", initials: "LN", hue: 20, match: 81, city: "Bengaluru", badge: "Interview set", source: "Resume" }],
  },
] as const;

function Card({ c }: { c: (typeof COLUMNS)[number]["cards"][number] }) {
  return (
    <div className="rounded-lg border border-line bg-white p-2 shadow-soft">
      <div className="flex items-center gap-1.5">
        <PersonAvatar initials={c.initials} hue={c.hue} size={22} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-left text-[10.5px] font-semibold leading-tight text-ink">{c.name}</p>
          <p className="truncate text-left text-[9px] text-subtle">{c.city}</p>
        </div>
        <MatchPill value={c.match} className="h-5 px-1.5 text-[9.5px]" />
      </div>
      <div className="mt-1.5 flex items-center justify-between gap-1">
        <span className="rounded-full bg-cream px-1.5 py-0.5 text-[8.5px] font-medium text-ink-2">{c.badge}</span>
        <span className="text-[8.5px] text-subtle">{c.source}</span>
      </div>
    </div>
  );
}

/** A compact, static picture of the real Hiring Board and app shell. Used behind the hero mascots. */
export function MiniApp({ className }: { className?: string }) {
  return (
    <div className={className} aria-hidden>
      <div className="pointer-events-none overflow-hidden rounded-2xl border border-line bg-[#f6f3ee] shadow-float">
        <div className="flex h-8 items-center gap-3 border-b border-line bg-white px-3">
          <span className="flex gap-1.5">
            <i className="size-2 rounded-full bg-ink/12" />
            <i className="size-2 rounded-full bg-ink/12" />
            <i className="size-2 rounded-full bg-ink/12" />
          </span>
          <span className="mx-auto flex h-5 items-center rounded-md bg-cream px-3 text-[10px] text-subtle ring-1 ring-line">risecrew.app / app/board</span>
          <span className="w-8" />
        </div>

        <div className="flex min-h-[280px] sm:min-h-[340px]">
          <aside className="hidden w-[148px] shrink-0 border-r border-line bg-[#f3efe8] sm:flex sm:flex-col">
            <div className="flex h-10 items-center gap-1 px-2.5">
              <LogoMark className="size-5" />
              <span className="text-[11px] font-semibold tracking-tight text-ink">RiseCrew</span>
            </div>
            <div className="mx-2 mb-2 flex items-center gap-1.5 rounded-lg border border-line bg-white px-1.5 py-1">
              <span className="grid size-5 place-items-center rounded-md bg-ink text-[8px] font-bold text-white">DC</span>
              <span className="min-w-0">
                <span className="block truncate text-[9.5px] font-semibold text-ink">Demo Co.</span>
                <span className="block text-[8px] text-subtle">India · Demo mode</span>
              </span>
            </div>
            <p className="px-2.5 pb-1 text-[8px] font-semibold uppercase tracking-[0.14em] text-subtle">Workspace</p>
            <nav className="space-y-0.5 px-1.5">
              {NAV.map((item) => (
                <div
                  key={item.label}
                  className={cn(
                    "flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[9.5px] font-medium",
                    item.active ? "bg-white text-ink shadow-soft" : "text-ink-2",
                  )}
                >
                  <item.Icon className="size-3 shrink-0" />
                  {item.label}
                </div>
              ))}
            </nav>
            <p className="mt-3 px-2.5 pb-1 text-[8px] font-semibold uppercase tracking-[0.14em] text-subtle">Your crew</p>
            <ul className="space-y-1 px-2 pb-3">
              {CREW.map((a) => (
                <li key={a.id} className="flex items-center gap-1.5">
                  <AgentAvatar agent={a.id} size="xs" />
                  <span className="min-w-0">
                    <span className="block text-[9.5px] font-semibold leading-tight text-ink">{a.name}</span>
                    <span className="block text-[8px] text-subtle">{a.status}</span>
                  </span>
                </li>
              ))}
            </ul>
          </aside>

          <div className="min-w-0 flex-1 bg-[#f6f3ee]">
            <div className="flex h-9 items-center justify-between gap-2 border-b border-line bg-white/80 px-3">
              <p className="truncate text-[10px] text-subtle">Demo Co. · Hiring Board</p>
              <div className="flex items-center gap-1.5">
                <span className="hidden h-6 items-center gap-1 rounded-full border border-line bg-white px-2 text-[9px] text-subtle sm:inline-flex">
                  <Search className="size-2.5" /> Find a candidate
                </span>
                <span className="rounded-full bg-[#ece8ff] px-2 py-0.5 text-[9px] font-semibold text-[#5b4bb4]">Demo mode</span>
              </div>
            </div>

            <div className="px-3 pt-2.5">
              <div className="flex items-end justify-between gap-2">
                <div className="text-left">
                  <p className="text-[13px] font-semibold tracking-tight text-ink">Hiring Board</p>
                  <p className="text-[9.5px] text-subtle">Every card shows who moved it and why.</p>
                </div>
              </div>
              <div className="mt-2 flex gap-1 overflow-hidden">
                {["Sourced", "Test sent", "Submitted", "AI reviewed", "Technical", "HR", "Offer", "Joined"].map((s, i) => (
                  <span
                    key={s}
                    className={cn(
                      "shrink-0 rounded-full px-1.5 py-0.5 text-[8.5px] font-medium",
                      i === 0 ? "bg-ink text-white" : "border border-line bg-white text-ink-2",
                    )}
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex gap-2 overflow-hidden p-3 pt-2">
              {COLUMNS.map((col, i) => (
                <div key={col.id} className={cn("w-[128px] shrink-0", i > 1 && "max-[520px]:hidden", i > 2 && "max-sm:hidden")}>
                  <div className="mb-1.5 flex items-center gap-1 px-0.5">
                    <span className="size-1.5 rounded-full" style={{ background: col.color }} />
                    <span className="text-[10px] font-semibold text-ink">{col.title}</span>
                    <span className="ml-auto text-[9px] text-subtle">{col.cards.length}</span>
                  </div>
                  <div className="space-y-1.5">
                    {col.cards.map((c) => (
                      <Card key={c.name} c={c} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
