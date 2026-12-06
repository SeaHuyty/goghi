import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/auth/jwt";

// Optimistic check only: it reads the signed cookie and redirects. Pages still load the user
// through getCurrentUser(), which is the real check.
const APP = ["/feed", "/post", "/profile", "/messages"];
const GUEST = ["/", "/login", "/signup"];

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = await verifySession(request.cookies.get(SESSION_COOKIE)?.value);

  if (!session && APP.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    const url = new URL("/login", request.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  if (session && GUEST.includes(pathname)) {
    return NextResponse.redirect(new URL("/feed", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Skip Next internals, the route handlers and static files.
  matcher: ["/((?!api|logout|_next/static|_next/image|.*\\.(?:png|jpg|svg|ico|webp|txt)$).*)"],
};
