"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronsUpDown, LogOut, PanelLeft, PanelLeftClose } from "lucide-react";
import { useEffect } from "react";
import { useHire, useHydrated } from "@/hooks/use-hire";
import { desks, needsOwner } from "@/lib/hire/store";
import { Tip } from "@/components/common/tip";
import { Logo, LogoMark } from "@/components/brand/logo";
import { AgentAvatar } from "@/components/crew/agent-avatar";
import { AgentPill } from "@/components/crew/agent-pill";
import { useSidebar, useSidebarHotkeys } from "@/hooks/use-sidebar";
import { AGENTS, CREW } from "@/lib/agents";
import { COMPANY } from "@/lib/mock";
import { cn } from "@/lib/utils";
import { APP_NAV } from "./nav";


const railEase = { type: "spring" as const, stiffness: 380, damping: 36 };

export function SidebarContent({
  onNavigate,
  collapsed = false,
  onToggle,
  layoutId = "side-active",
}: {
  onNavigate?: () => void;
  collapsed?: boolean;
  onToggle?: () => void;
  layoutId?: string;
}) {
  const path = usePathname();
  const s = useHire();
  const ready = useHydrated();
  const crew = desks(s);
  const crewText = Object.fromEntries(crew.map((d) => [d.agent, ready ? d.status : "Idle"])) as Record<(typeof CREW)[number], string>;
  const crewPulse = Object.fromEntries(crew.map((d) => [d.agent, ready && (d.mood === "working" || d.mood === "needs")])) as Record<(typeof CREW)[number], boolean>;
  const waiting = ready ? needsOwner(s).length : 0;
  const companyName = ready && s.company?.name ? s.company.name : COMPANY.name;
  const companyMark = companyName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || "")
    .join("")
    .toUpperCase();
  return (
    <div className="flex h-full flex-col">
      <div className={cn("flex h-16 items-center", collapsed ? "justify-center px-2" : "justify-between gap-2 px-4")}>
        {collapsed ? (
          <Link href="/app" aria-label="RiseCrew home" className="grid size-9 place-items-center">
            <LogoMark className="size-7 transition-transform duration-300 hover:-rotate-6" />
          </Link>
        ) : (
          <Logo href="/app" />
        )}
        {onToggle && !collapsed && (
          <Tip label="Collapse sidebar (Ctrl+B)" side="bottom">
            <button
              type="button"
              onClick={onToggle}
              aria-label="Collapse sidebar"
              className="grid size-8 place-items-center rounded-lg text-subtle transition hover:bg-white hover:text-ink"
            >
              <PanelLeftClose className="size-4" />
            </button>
          </Tip>
        )}
      </div>

      <div className={cn(collapsed ? "px-2" : "px-3")}>
        {collapsed ? (
          <Tip label={`${companyName} · ${COMPANY.city}`} side="right">
            <button className="grid size-10 w-full place-items-center rounded-xl border border-line bg-white shadow-soft" aria-label={companyName}>
              <span className="grid size-8 place-items-center rounded-lg bg-ink text-[12px] font-bold text-white">{companyMark}</span>
            </button>
          </Tip>
        ) : (
          <button className="flex w-full items-center gap-2.5 rounded-xl border border-line bg-white px-2.5 py-2 text-left shadow-soft transition hover:border-ink/15">
            <span className="grid size-8 place-items-center rounded-lg bg-ink text-[12px] font-bold text-white">{companyMark}</span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[13px] font-semibold text-ink">{companyName}</span>
              <span className="block text-[11.5px] text-subtle">
                {COMPANY.city} · {COMPANY.plan}
              </span>
            </span>
            <ChevronsUpDown className="size-3.5 text-subtle" />
          </button>
        )}
      </div>

      <nav className={cn("mt-5", collapsed ? "px-2" : "px-3")} aria-label="App">
        {!collapsed && <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle/80">Workspace</p>}
        <ul className="space-y-0.5">
          {APP_NAV.map((n) => {
            const active = n.match(path);
            const item = (
              <Link
                href={n.href}
                onClick={onNavigate}
                aria-label={n.label}
                className={cn(
                  "relative flex h-9 items-center rounded-xl text-[13.5px] font-medium transition-colors",
                  collapsed ? "justify-center px-0" : "gap-2.5 px-2.5",
                  active ? "text-ink" : "text-subtle hover:bg-white hover:text-ink",
                )}
              >
                {active && (
                  <motion.span
                    layoutId={layoutId}
                    className="absolute inset-0 rounded-xl border border-line bg-white shadow-soft"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                )}
                <n.icon className="relative size-[17px]" strokeWidth={active ? 2.2 : 1.8} />
                {!collapsed && <span className="relative flex-1">{n.label}</span>}
                {n.href === "/app/workspace" && waiting > 0 && !collapsed && <span className="relative grid size-5 place-items-center rounded-full bg-brand text-[10.5px] font-bold text-white" aria-label={`${waiting} waiting for you`}>{waiting}</span>}
                {n.href === "/app/workspace" && waiting > 0 && collapsed && <span className="absolute right-1.5 top-1 size-1.5 rounded-full bg-brand" />}
              </Link>
            );
            return (
              <li key={n.href}>
                {collapsed ? (
                  <Tip label={n.label} side="right">
                    {item}
                  </Tip>
                ) : (
                  item
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <div className={cn("mt-6", collapsed ? "px-2" : "px-3")}>
        {!collapsed && <p className="px-2.5 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle/80">Your crew</p>}
        <ul className={cn(collapsed ? "space-y-1.5" : "space-y-1")}>
          {CREW.map((id) => {
            const row = (
              <Link
                href="/app/office"
                onClick={onNavigate}
                aria-label={`${AGENTS[id].name} · ${crewText[id]}`}
                className={cn("flex items-center rounded-xl transition hover:bg-white", collapsed ? "justify-center py-1" : "gap-2.5 px-2 py-1.5")}
              >
                <AgentAvatar agent={id} size="sm" mood={crewPulse[id] ? "working" : "idle"} />
                {!collapsed && (
                  <>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block text-[12.5px] font-semibold text-ink">{AGENTS[id].name}</span>
                      <span className="block truncate text-[11px] text-subtle">{AGENTS[id].role}</span>
                    </span>
                    <AgentPill agent={id} size="sm" pulse={crewPulse[id]}>
                      {crewText[id]}
                    </AgentPill>
                  </>
                )}
              </Link>
            );
            return (
              <li key={id}>
                {collapsed ? (
                  <Tip label={`${AGENTS[id].name} · ${crewText[id]}`} side="right">
                    {row}
                  </Tip>
                ) : (
                  row
                )}
              </li>
            );
          })}
        </ul>
      </div>

      <div className={cn("mt-auto", collapsed ? "p-2" : "p-3")}>
        {collapsed ? (
          <div className="flex flex-col items-center gap-2">
            {onToggle && (
              <Tip label="Expand sidebar (Ctrl+B)" side="right">
                <button
                  type="button"
                  onClick={onToggle}
                  aria-label="Expand sidebar"
                  className="grid size-9 place-items-center rounded-lg text-subtle transition hover:bg-white hover:text-ink"
                >
                  <PanelLeft className="size-4" />
                </button>
              </Tip>
            )}
            <Tip label={`${COMPANY.owner} · Exit demo`} side="right">
              <Link href="/" aria-label="Exit demo" className="grid size-9 place-items-center rounded-full bg-ink text-[11px] font-semibold text-white">
                DO
              </Link>
            </Tip>
          </div>
        ) : (
          <div className="rounded-2xl border border-line bg-white p-3 shadow-soft">
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 place-items-center rounded-full bg-ink text-[11px] font-semibold text-white">DO</span>
              <span className="min-w-0 flex-1 leading-tight">
                <span className="block text-[12.5px] font-semibold text-ink">{COMPANY.owner}</span>
                <span className="block text-[11px] text-subtle">Owner · approves steps</span>
              </span>
              <Tip label="Exit demo" side="top">
                <Link href="/" aria-label="Exit demo" className="grid size-7 place-items-center rounded-lg text-subtle hover:bg-cream hover:text-ink">
                  <LogOut className="size-3.5" />
                </Link>
              </Tip>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function MobileDrawer({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="lg:hidden">
          <motion.button
            type="button"
            aria-label="Close navigation"
            className="fixed inset-0 z-50 bg-ink/25 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-line bg-white shadow-float"
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={railEase}
            drag="x"
            dragDirectionLock
            dragConstraints={{ left: -280, right: 0 }}
            dragElastic={0.08}
            onDragEnd={(_, info) => {
              if (info.offset.x < -80 || info.velocity.x < -400) onClose();
            }}
          >
            {children}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Sidebar() {
  const { collapsed, toggleCollapsed, mobileOpen, setMobileOpen } = useSidebar();
  useSidebarHotkeys();

  return (
    <>
      <motion.div
        initial={false}
        animate={{ width: collapsed ? 72 : 248 }}
        transition={railEase}
        className="hidden shrink-0 overflow-hidden border-r border-line bg-cream-2 lg:block"
      >
        <aside className="sticky top-0 h-dvh w-full">
          <SidebarContent collapsed={collapsed} onToggle={toggleCollapsed} layoutId="side-active" />
        </aside>
      </motion.div>
      <MobileDrawer open={mobileOpen} onClose={() => setMobileOpen(false)}>
        <SidebarContent onNavigate={() => setMobileOpen(false)} layoutId="side-active-mobile" />
      </MobileDrawer>
    </>
  );
}
