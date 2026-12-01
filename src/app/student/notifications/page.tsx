"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Card } from "@/components/app/page-header";
import { btn } from "@/components/app/btn";
import { markNotesSeen, seenNoteIds } from "@/components/student/shell";
import { liveNotices, signedIn } from "@/lib/student-portal/client";

export default function NotificationsPage() {
  const router = useRouter();
  const [rows, setRows] = useState<{ id: string; text: string; href?: string }[]>([]);
  const [seen, setSeen] = useState<string[]>([]);

  useEffect(() => {
    if (!signedIn()) {
      router.replace("/student/login");
      return;
    }
    liveNotices()
      .then((rows) => {
        setRows(rows);
        setSeen(seenNoteIds());
      })
      .catch(() => setRows([]));
  }, [router]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h1 className="text-[26px] font-semibold tracking-[-0.04em] text-ink">Notifications</h1>
        {rows.length > 0 && (
          <button
            type="button"
            className={btn.ghost}
            onClick={() => {
              markNotesSeen(rows.map((r) => r.id));
              setSeen(rows.map((r) => r.id));
            }}
          >
            Mark read
          </button>
        )}
      </div>
      <ul className="space-y-2">
        {rows.map((n) => (
          <li key={n.id}>
            <Card className="flex items-start gap-3 px-4 py-3">
              {!seen.includes(n.id) && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand" />}
              <p className="text-[13.5px] text-ink">{n.href ? <Link href={n.href} className="underline">{n.text}</Link> : n.text}</p>
            </Card>
          </li>
        ))}
      </ul>
      {rows.length === 0 && <p className="text-[13px] text-subtle">No updates yet. When a company moves your application, it shows up here.</p>}
    </div>
  );
}
