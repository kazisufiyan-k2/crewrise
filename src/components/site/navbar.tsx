"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, useMotionValueEvent, useScroll } from "framer-motion";
import { ArrowRight, Menu } from "lucide-react";
import { useState } from "react";
import { Logo } from "@/components/brand/logo";
import { HiringDemoLink, StudentDemoButton } from "@/components/site/demo-links";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

export const NAV = [
  { href: "/", label: "Home" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/#for-students", label: "For students" },
  { href: "/about", label: "About us" },
];

export function Navbar() {
  const path = usePathname();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  useMotionValueEvent(scrollY, "change", (v) => setScrolled(v > 12));

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-5">
      <motion.nav
        initial={{ y: -16, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          "mx-auto flex h-14 max-w-6xl items-center justify-between rounded-2xl border px-3 pl-4 transition-all duration-300 sm:h-[60px]",
          scrolled ? "border-line bg-white/85 shadow-float backdrop-blur-xl" : "border-transparent bg-white/0",
        )}
        aria-label="Main"
      >
        <Logo />
        <ul className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => {
            const active = n.href === "/" ? path === "/" : path.startsWith(n.href);
            return (
              <li key={n.href}>
                <Link
                  href={n.href}
                  className={cn(
                    "relative rounded-full px-3.5 py-2 text-[14px] font-medium transition-colors",
                    active ? "text-ink" : "text-subtle hover:text-ink",
                  )}
                >
                  {active && (
                    <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-full bg-ink/[0.05]" transition={{ type: "spring", stiffness: 400, damping: 32 }} />
                  )}
                  {n.label}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="flex items-center gap-2">
          <Link href="/login" className="hidden h-9 items-center rounded-full border border-line bg-white px-4 text-[14px] font-medium text-ink transition hover:border-ink/20 sm:inline-flex">
            Log in
          </Link>
          <StudentDemoButton className="hidden h-9 items-center rounded-full border border-line bg-white px-3.5 text-[14px] font-medium text-ink transition hover:border-ink/20 md:inline-flex">
            Student demo
          </StudentDemoButton>
          <HiringDemoLink className="group inline-flex h-9 items-center gap-1.5 rounded-full bg-ink px-4 text-[14px] font-medium text-white shadow-[0_6px_16px_-6px_rgba(22,21,29,0.6)] transition hover:bg-ink-2">
            Try demo
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </HiringDemoLink>
          <Sheet>
            <SheetTrigger className="grid size-9 place-items-center rounded-full border border-line bg-white md:hidden" aria-label="Open menu">
              <Menu className="size-4" />
            </SheetTrigger>
            <SheetContent side="right" className="w-72 bg-cream p-6">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <Logo />
              <ul className="mt-8 space-y-1">
                {NAV.map((n) => (
                  <li key={n.href}>
                    <Link href={n.href} className="block rounded-xl px-3 py-2.5 text-[15px] font-medium text-ink hover:bg-white">
                      {n.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <Link href="/login" className="block rounded-xl px-3 py-2.5 text-[15px] font-medium text-ink hover:bg-white">
                    Log in
                  </Link>
                </li>
                <li>
                  <StudentDemoButton className="block w-full rounded-xl px-3 py-2.5 text-left text-[15px] font-medium text-ink hover:bg-white">
                    Student demo
                  </StudentDemoButton>
                </li>
                <li>
                  <HiringDemoLink className="block rounded-xl px-3 py-2.5 text-[15px] font-medium text-ink hover:bg-white">
                    Hiring team demo
                  </HiringDemoLink>
                </li>
              </ul>
            </SheetContent>
          </Sheet>
        </div>
      </motion.nav>
    </header>
  );
}
