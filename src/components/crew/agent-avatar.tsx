import Image from "next/image";
import { AGENTS } from "@/lib/agents";
import type { AgentId } from "@/lib/types";
import { cn } from "@/lib/utils";

const sizes = { xs: 22, sm: 28, md: 36, lg: 44, xl: 56 } as const;

export function AgentAvatar({
  agent,
  size = "md",
  className,
  happy,
}: {
  agent: AgentId;
  size?: keyof typeof sizes;
  className?: string;
  happy?: boolean;
}) {
  const a = AGENTS[agent];
  const px = sizes[size];
  return (
    <span
      className={cn("relative inline-flex shrink-0 rounded-full ring-1", a.soft, a.ring, className)}
      style={{ width: px, height: px }}
      title={`${a.name} · ${a.role}`}
    >
      <span className="absolute inset-0 overflow-hidden rounded-full">
        <Image
          src={happy ? a.img.happy : a.img.working}
          alt=""
          width={px * 3}
          height={px * 3}
          className="absolute left-1/2 top-[14%] h-[135%] w-[135%] max-w-none -translate-x-1/2 object-contain object-top"
        />
      </span>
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
