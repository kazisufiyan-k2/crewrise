import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { HiringDemoLink } from "@/components/site/demo-links";
import { Mascot } from "@/components/crew/mascot";

const cols = [
  {
    title: "Product",
    links: [
      { href: "/how-it-works", label: "How it works" },
      { href: "/app/workspace", label: "Hiring workspace" },
      { href: "/app/board", label: "Hiring board" },
      { href: "/app", label: "Try demo" },
    ],
  },
  {
    title: "For Students",
    links: [
      { href: "/#for-students", label: "For students" },
      { href: "/student/login", label: "I'm looking for a job" },
      { href: "/students", label: "How Rise helps" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/about", label: "About us" },
      { href: "/about#team", label: "Team terise" },
      { href: "/login", label: "Log in" },
    ],
  },
  {
    title: "Resources",
    links: [
      { href: "/#faq", label: "FAQ" },
      { href: "/how-it-works#safety", label: "Safety rules" },
      { href: "/how-it-works#tools", label: "Tools we use" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-line bg-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.5fr_repeat(4,1fr)]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-subtle">Hire by proof, not by resume. An AI hiring crew for small businesses, with a human in charge.</p>
          <div className="mt-5 flex items-end gap-1" aria-hidden>
            {(["captain", "scout", "proof", "rise"] as const).map((a) => (
              <Mascot key={a} agent={a} mood="idle" size={44} shadow={false} />
            ))}
          </div>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-subtle">{c.title}</p>
            <ul className="mt-4 space-y-2.5">
              {c.links.map((l) => (
                <li key={l.href}>
                  {l.href === "/app" ? (
                    <HiringDemoLink className="text-[14px] text-ink-2 transition hover:text-brand">{l.label}</HiringDemoLink>
                  ) : (
                    <Link href={l.href} className="text-[14px] text-ink-2 transition hover:text-brand">
                      {l.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-5 py-6 text-[13px] text-subtle sm:flex-row sm:items-center sm:px-8">
          <p>© 2026 RiseCrew. All rights reserved.</p>
          <p>Made in Surat, Gujarat · Built for Homingo Hackathon Edition 01</p>
          <p>Demo data only. No real candidates.</p>
        </div>
      </div>
    </footer>
  );
}
