"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { login } from "@/lib/student-portal/client";

export function clearHiringCookie() {
  document.cookie = "rc_role=; path=/; max-age=0";
}

export function HiringDemoLink({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <Link href="/app" className={className} onClick={clearHiringCookie}>
      {children}
    </Link>
  );
}

export function StudentDemoButton({ className, children }: { className?: string; children: React.ReactNode }) {
  const router = useRouter();
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        void login("aarav.shah@example.com", "demo1234")
          .then(() => {
            document.cookie = "rc_role=student; path=/; max-age=1209600";
            router.push("/student");
          })
          .catch(() => toast.error("Demo student is not available"));
      }}
    >
      {children}
    </button>
  );
}
