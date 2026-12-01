import { cookies } from "next/headers";
import { StudentShell } from "@/components/student/shell";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const authed = (await cookies()).get("rc_role")?.value === "student";
  return <StudentShell authed={authed}>{children}</StudentShell>;
}
