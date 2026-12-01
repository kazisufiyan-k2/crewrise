import { NextResponse, type NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  if (request.cookies.get("rc_role")?.value === "student" && request.nextUrl.pathname.startsWith("/app")) {
    return NextResponse.redirect(new URL("/student", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/app/:path*"] };
