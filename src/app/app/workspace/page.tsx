"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { MessagesSquare } from "lucide-react";
import { useEffect } from "react";
import { EmptyState } from "@/components/app/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { btn } from "@/components/app/btn";
import { useHire, useHydrated } from "@/hooks/use-hire";
import { activeRun } from "@/lib/hire/store";

export default function WorkspaceIndex() {
  const router = useRouter();
  const ready = useHydrated();
  const run = activeRun(useHire());

  useEffect(() => {
    if (ready && run) router.replace(`/app/workspace/${run.id}`);
  }, [ready, run, router]);

  if (!ready || run) return <div className="p-8"><Skeleton className="h-64 rounded-3xl" /></div>;
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <EmptyState
        icon={<MessagesSquare className="size-5" />}
        title="No hire in progress"
        text="Describe a role on Home. Captain plans it here and waits for your approval."
        action={<Link href="/app" className={btn.primary}>Start a new hire</Link>}
      />
    </div>
  );
}
