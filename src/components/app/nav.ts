import { Home, FolderOpen, MessagesSquare, FileCheck2, KanbanSquare, Building2, GraduationCap } from "lucide-react";

export const APP_NAV = [
  { href: "/app", label: "Home", icon: Home, match: (p: string) => p === "/app" },
  { href: "/app/openings", label: "Openings", icon: FolderOpen, match: (p: string) => p.startsWith("/app/openings") },
  { href: "/app/workspace", label: "Hiring workspace", icon: MessagesSquare, match: (p: string) => p.startsWith("/app/workspace") },
  { href: "/app/work-test", label: "Work test", icon: FileCheck2, match: (p: string) => p.startsWith("/app/work-test") },
  { href: "/app/board", label: "Hiring Board", icon: KanbanSquare, match: (p: string) => p.startsWith("/app/board") || p.startsWith("/app/candidates") },
  { href: "/app/office", label: "AI Office", icon: Building2, match: (p: string) => p.startsWith("/app/office") },
  { href: "/student/login", label: "Student portal", icon: GraduationCap, match: (p: string) => p.startsWith("/student") },
];

export const TITLES: { test: (p: string) => boolean; title: string }[] = [
  { test: (p) => p === "/app", title: "Home" },
  { test: (p) => p.startsWith("/app/openings"), title: "Openings" },
  { test: (p) => p.startsWith("/app/workspace"), title: "Hiring workspace" },
  { test: (p) => p.startsWith("/app/work-test"), title: "Work test" },
  { test: (p) => p.startsWith("/app/board"), title: "Hiring Board" },
  { test: (p) => p.startsWith("/app/candidates"), title: "Candidate profile" },
  { test: (p) => p.startsWith("/app/office"), title: "AI Office" },
  { test: (p) => p.startsWith("/app/offer"), title: "Offer" },
  { test: (p) => p.startsWith("/app/student"), title: "Student" },
];
