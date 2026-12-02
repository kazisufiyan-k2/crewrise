import Image from "next/image";
import { AGENTS } from "@/lib/agents";
import type { AgentId } from "@/lib/types";
import { cn } from "@/lib/utils";

const sizes = { xs: 22, sm: 28, md: 36, lg: 44, xl: 56 } as const;

/** idle = still; working = orbit; thinking = slower orbit; active = breathing status dot. */
export type AgentMood = "idle" | "working" | "thinking" | "active";

function Orbit({ speed }: { speed: "working" | "thinking" }) {
  return (
    <svg
      className={cn("pointer-events-none absolute inset-[-4px] size-[calc(100%+8px)] text-current", speed === "working" ? "animate-agent-spin" : "animate-agent-spin-slow")}
      viewBox="0 0 36 36"
      aria-hidden
    >
      <circle cx="18" cy="18" r="16.5" fill="none" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1.5" />
      <circle cx="18" cy="18" r="16.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="14 90" />
    </svg>
  );
}

/** Circular crop of the agent portrait, with a quiet orbit while the agent is working. */
export function AgentAvatar({
  agent,
  size = "md",
  className,
  mood = "idle",
  happy,
}: {
  agent: AgentId;
  size?: keyof typeof sizes;
  className?: string;
  mood?: AgentMood;
  happy?: boolean;
}) {
  const a = AGENTS[agent];
  const px = sizes[size];
  const busy = mood === "working" || mood === "thinking";
  const useHappy = happy ?? !busy;
  return (
    <span
      className={cn("relative inline-flex shrink-0 rounded-full ring-1", a.soft, a.ring, className)}
      style={{ width: px, height: px }}
      title={`${a.name} · ${a.role}`}
      data-agent={agent}
      data-mood={mood}
    >
      {busy && (
        <span className="absolute inset-0 z-10" style={{ color: a.hex }}>
          <Orbit speed={mood} />
        </span>
      )}
      <span className="absolute inset-0 overflow-hidden rounded-full">
        <Image
          src={useHappy ? a.img.happy : a.img.working}
          alt=""
          width={px * 3}
          height={px * 3}
          className="absolute left-1/2 top-[14%] h-[135%] w-[135%] max-w-none -translate-x-1/2 object-contain object-top"
        />
      </span>
      {mood === "active" && (
        <span className="absolute -bottom-0.5 -right-0.5 z-10 size-1.5 rounded-full animate-agent-breathe" style={{ background: a.hex }} aria-hidden />
      )}
    </span>
  );
}

export function AgentLabel({ agent, className, showRole = true }: { agent: AgentId; className?: string; showRole?: boolean }) {
  const a = AGENTS[agent];
  return (
    <span className={cn("inline-flex items-baseline gap-1.5", className)}>
      <span className="font-semibold text-ink">{a.name}</span>
      {showRole && <span className="text-xs text-subtle">{a.role}</span>}
    </span>
  );
}

/** A tidy row of agent portraits with a gentle stagger on first paint. */
export function AgentRow({
  agents,
  dark = false,
  className,
  mood = "idle",
}: {
  agents: AgentId[];
  dark?: boolean;
  className?: string;
  mood?: AgentMood;
}) {
  return (
    <ul className={cn("grid gap-3", className)} style={{ gridTemplateColumns: `repeat(${agents.length}, minmax(0, 1fr))` }}>
      {agents.map((id, i) => {
        const a = AGENTS[id];
        return (
          <li
            key={id}
            className={cn("rounded-xl border p-3 animate-agent-enter", dark ? "border-white/15 bg-white/[0.04]" : "border-line bg-white")}
            style={{ animationDelay: `${i * 90}ms` }}
          >
            <AgentAvatar agent={id} size="lg" mood={mood} className={dark ? "ring-white/25" : undefined} />
            <p className={cn("mt-2.5 text-[13px] font-semibold", dark ? "text-white" : "text-ink")}>{a.name}</p>
            <p className={cn("text-[11.5px] leading-snug", dark ? "text-white/60" : "text-subtle")}>{a.role}</p>
          </li>
        );
      })}
    </ul>
  );
}
