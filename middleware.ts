import { NextResponse, type NextRequest } from "next/server";

/**
 * - Exposes the request path to server components (for login redirects).
 * - CSRF: rejects cross-origin state-changing API requests (cookies are SameSite=Lax too).
 * - Admin area: requires a session cookie (fine-grained permission checks run server-side).
 */
export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const method = req.method.toUpperCase();
  if (pathname.startsWith("/api/") && !["GET", "HEAD", "OPTIONS"].includes(method) && !pathname.startsWith("/api/webhooks/")) {
    const origin = req.headers.get("origin");
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    if (origin && host && new URL(origin).host !== host) {
      return NextResponse.json({ ok: false, error: { code: "csrf_rejected", message: "Cross-origin request blocked" } }, { status: 403 });
    }
  }
  const PROTECTED = ["/admin", "/profile", "/wishlist", "/saved-comparisons", "/my-reviews", "/notifications", "/settings"];
  if (PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`)) && !req.cookies.get("rs_session")) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(url);
  }
  const headers = new Headers(req.headers);
  headers.set("x-pathname", pathname + search);
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|robots.txt|sitemap.xml).*)"] };
