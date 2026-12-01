import { cookies } from "next/headers";
import { Inter } from "next/font/google";
import { StudentNav } from "@/components/student/nav";

const inter = Inter({ subsets: ["latin"] });

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const authed = (await cookies()).get("rc_role")?.value === "student";
  return (
    <div className={`${inter.className} min-h-dvh bg-background text-ink`}>
      <StudentNav authed={authed} />
      <div className="mx-auto max-w-3xl px-4 py-6">{children}</div>
    </div>
  );
}
