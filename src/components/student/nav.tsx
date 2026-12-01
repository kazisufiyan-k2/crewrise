"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Briefcase, ClipboardList, LogOut, UserRound } from "lucide-react";
import { logout } from "@/lib/student-portal/client";

const LINKS = [
  { href: "/student", label: "Roles", icon: Briefcase },
  { href: "/student/profile", label: "Profile", icon: UserRound },
  { href: "/student/applications", label: "Applications", icon: ClipboardList },
];

export function StudentNav({ authed }: { authed: boolean }) {
  const path = usePathname();
  const router = useRouter();
  if (path.startsWith("/student/login")) return null;
  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex h-14 max-w-3xl items-center gap-4 px-4">
        <Link href="/student" className="text-[15px] font-semibold tracking-tight">RiseCrew</Link>
        {authed && (
          <nav className="flex items-center gap-1 text-[13px]">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 ${path === l.href ? "bg-cream text-ink" : "text-subtle"}`}>
                <l.icon className="size-4" /> {l.label}
              </Link>
            ))}
          </nav>
        )}
        <button
          type="button"
          className="ml-auto inline-flex items-center gap-1 text-[13px] text-subtle"
          onClick={() => {
            logout();
            router.push("/student/login");
          }}
        >
          <LogOut className="size-4" /> Log out
        </button>
      </div>
    </header>
  );
}
