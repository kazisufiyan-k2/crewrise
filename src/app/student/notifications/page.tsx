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
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.03em] text-ink">Notifications</h1>
          <p className="mt-1 text-[14px] text-subtle">Updates when a company moves your application.</p>
        </div>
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
      {rows.length > 0 ? (
        <Card className="divide-y divide-line rounded-xl">
          {rows.map((n) => (
            <div key={n.id} className="flex items-start gap-3 px-5 py-3.5">
              <span className={`mt-1.5 size-2 shrink-0 rounded-full ${seen.includes(n.id) ? "bg-line" : "bg-rise"}`} />
              <p className="text-[14px] text-ink">{n.href ? <Link href={n.href} className="hover:underline">{n.text}</Link> : n.text}</p>
            </div>
          ))}
        </Card>
      ) : (
        <Card className="rounded-xl px-6 py-10 text-center">
          <p className="text-[16px] font-semibold text-ink">No updates yet</p>
          <p className="mt-1 text-[14px] text-subtle">When a company moves your application, it shows up here.</p>
        </Card>
      )}
    </div>
  );
}
