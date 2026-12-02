import { AgentAvatar } from "@/components/crew/agent-avatar";
import { AGENTS } from "@/lib/agents";
import type { AgentId } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Clean status pill for an agent: a tiny pulsing colored dot and a short label.
 * Use this instead of spinners or dot bubbles.
 */
export function AgentPill({
  agent,
  children,
  pulse = true,
  className,
  size = "md",
}: {
  agent: AgentId;
  children: React.ReactNode;
  pulse?: boolean;
  className?: string;
  size?: "sm" | "md";
}) {
  const a = AGENTS[agent];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border bg-white font-medium text-ink-2 shadow-soft",
        size === "md" ? "h-7 px-2.5 text-[12px]" : "h-6 px-2 text-[11px]",
        className,
      )}
      style={{ borderColor: `${a.hex}33` }}
    >
      <span className="relative grid size-2 place-items-center" aria-hidden>
        {pulse && <span className="absolute inset-0 animate-pulse-ring rounded-full" style={{ background: a.hex }} />}
        <span className="relative size-2 rounded-full" style={{ background: a.hex }} />
      </span>
      {children}
    </span>
  );
}

/** Same idea inside a dark or colored button. Pass an agent to show its orbiting icon. */
export function BusyLabel({ children, agent }: { children: React.ReactNode; agent?: AgentId }) {
  return (
    <span className="inline-flex items-center gap-2">
      {agent ? (
        <AgentAvatar agent={agent} size="xs" mood="working" className="border-white/25 bg-white/15 text-white" />
      ) : (
        <span className="relative grid size-2 place-items-center" aria-hidden>
          <span className="absolute inset-0 animate-pulse-ring rounded-full bg-white" />
          <span className="relative size-2 rounded-full bg-white" />
        </span>
      )}
      {children}
    </span>
  );
}
