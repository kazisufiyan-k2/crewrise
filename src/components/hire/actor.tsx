import { AgentAvatar, type AgentMood } from "@/components/crew/agent-avatar";
import { AGENTS } from "@/lib/agents";
import type { Actor } from "@/lib/hire/types";
import { cn } from "@/lib/utils";

const px = { xs: 22, sm: 28, md: 36 } as const;

/** Avatar for whoever did something: an agent, or "You" for the owner. */
export function ActorAvatar({ by, size = "sm", className, mood = "idle" }: { by: Actor; size?: keyof typeof px; className?: string; mood?: AgentMood }) {
  if (by === "owner") {
    return (
      <span
        className={cn("grid shrink-0 place-items-center rounded-full bg-ink font-semibold text-white", size === "xs" ? "text-[8.5px]" : "text-[10px]", className)}
        style={{ width: px[size], height: px[size] }}
        title="You · Owner"
      >
        You
      </span>
    );
  }
  return <AgentAvatar agent={by} size={size} className={className} mood={mood} />;
}

export const actorName = (by: Actor) => (by === "owner" ? "You" : AGENTS[by].name);
