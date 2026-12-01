import { cn } from "@/lib/utils";

const tones = ["#E8E9F8", "#E4F0E8", "#F3ECE0", "#E6ECF4", "#F4E7EA"];

export function PersonAvatar({
  initials,
  hue,
  size = 36,
  className,
  blind,
}: {
  initials: string;
  hue: number;
  size?: number;
  className?: string;
  blind?: boolean;
}) {
  return (
    <span
      className={cn("inline-grid shrink-0 place-items-center rounded-full font-semibold text-ink-2 ring-2 ring-white", className)}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        background: blind ? "#EAE4D9" : tones[Math.abs(Math.round(hue)) % tones.length],
      }}
      aria-hidden
    >
      {blind ? "?" : initials}
    </span>
  );
}
