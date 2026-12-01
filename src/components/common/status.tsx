import { cn } from "@/lib/utils";

const TONES = {
  green: "bg-ok/10 text-ok ring-ok/15",
  amber: "bg-warn/10 text-[#a86a00] ring-warn/20",
  red: "bg-bad/10 text-bad ring-bad/15",
  brand: "bg-brand-soft text-brand ring-brand/15",
  gray: "bg-ink/5 text-ink-2 ring-ink/10",
  scout: "bg-scout-soft text-scout ring-scout/15",
  proof: "bg-proof-soft text-[#c25f08] ring-proof/20",
  rise: "bg-rise-soft text-[#13865c] ring-rise/20",
  captain: "bg-captain-soft text-captain ring-captain/15",
} as const;

export type Tone = keyof typeof TONES;

export function Pill({
  tone = "gray",
  children,
  className,
  dot,
}: {
  tone?: Tone;
  children: React.ReactNode;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span className={cn("inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[11.5px] font-medium ring-1 ring-inset", TONES[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function badgeTone(label: string): Tone {
  const l = label.toLowerCase();
  if (l.includes("false")) return "red";
  if (l.includes("verified") || l.includes("passed")) return "green";
  if (l.includes("pending") || l.includes("relocation")) return "amber";
  if (l.includes("interview")) return "brand";
  return "gray";
}
