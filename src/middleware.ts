import { NextRequest, NextResponse } from "next/server";

// Lightweight edge guard: blocks unauthenticated access to admin UI early.
// Full session validation and RBAC still run server-side in the admin layout and APIs.
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const hasCookie = Boolean(req.cookies.get("hamyar_session")?.value);
    if (!hasCookie) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = `?next=${encodeURIComponent(pathname)}`;
      return NextResponse.redirect(url);
    }
  }
  if (pathname === "/admin/login") {
    const hasCookie = Boolean(req.cookies.get("hamyar_session")?.value);
    if (hasCookie) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
