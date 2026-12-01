import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden className={cn("size-7", className)}>
      <rect width="32" height="32" rx="9" className="fill-ink" />
      <path d="M9 21.5 16 10l7 11.5" fill="none" stroke="#FBF8F3" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="16" cy="23.4" r="2.2" fill="#8f84ff" />
    </svg>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2", className)} aria-label="RiseCrew home">
      <LogoMark className="transition-transform duration-300 group-hover:-rotate-6" />
      <span className="text-[17px] font-semibold tracking-[-0.03em] text-ink">RiseCrew</span>
    </Link>
  );
}
