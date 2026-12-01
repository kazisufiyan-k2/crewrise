import { Database, ScanSearch } from "lucide-react";
import { cn } from "@/lib/utils";

export function OlostepBadge({ className, label = "Checked with Olostep" }: { className?: string; label?: string }) {
  return (
    <span className={cn("inline-flex h-6 items-center gap-1.5 rounded-full bg-proof-soft px-2.5 text-[11.5px] font-semibold text-[#b85a06] ring-1 ring-inset ring-proof/25", className)}>
      <ScanSearch className="size-3.5" />
      {label}
    </span>
  );
}

export function CrustdataBadge({ className, label = "Found via Crustdata" }: { className?: string; label?: string }) {
  return (
    <span className={cn("inline-flex h-6 items-center gap-1.5 rounded-full bg-scout-soft px-2.5 text-[11.5px] font-semibold text-scout ring-1 ring-inset ring-scout/20", className)}>
      <Database className="size-3.5" />
      {label}
    </span>
  );
}
