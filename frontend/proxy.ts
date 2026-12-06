import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE, callAuth, needsRefresh, sessionCookies, type Tokens } from "@/lib/auth/tokens";

// Pages for guests: the landing page and the auth forms. A logged-in user goes to the feed instead.
const GUEST_PAGES = ["/", "/login", "/signup"];
// Always reachable: clears the cookies (used when a token points at a deleted user).
const OPEN_PAGES = ["/logout"];

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/register") return NextResponse.redirect(new URL("/signup", request.url));
  if (OPEN_PAGES.includes(pathname)) return NextResponse.next();

  const isGuestPage = GUEST_PAGES.includes(pathname);
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;

  // A valid access token (not about to expire): logged in.
  if (!needsRefresh(access)) {
    return isGuestPage ? NextResponse.redirect(new URL("/feed", request.url)) : NextResponse.next();
  }

  // Expired or about to: swap the refresh token for new tokens (auth-service rotates them).
  if (refresh) {
    try {
      const tokens = await callAuth<Tokens>("/auth/refresh", { refresh_token: refresh });
      const cookies = sessionCookies(tokens);
      for (const [name, value] of cookies) request.cookies.set(name, value);
      const response = isGuestPage
        ? NextResponse.redirect(new URL("/feed", request.url))
        : NextResponse.next({ request: { headers: request.headers } });
      for (const [name, value, options] of cookies) response.cookies.set(name, value, options);
      return response;
    } catch {}
  }

  // Not logged in.
  if (isGuestPage) return clearSession(NextResponse.next());
  if (pathname.startsWith("/api/")) {
    return clearSession(NextResponse.json({ error: "not signed in" }, { status: 401 }));
  }
  const login = new URL("/login", request.url);
  login.searchParams.set("next", pathname + search);
  return clearSession(NextResponse.redirect(login));
}

function clearSession(response: NextResponse) {
  response.cookies.delete(ACCESS_COOKIE);
  response.cookies.delete(REFRESH_COOKIE);
  return response;
}

export const config = {
  // Skip Next internals and static files (anything with a file extension).
  matcher: ["/((?!_next/static|_next/image|.*\\.[\\w]+$).*)"],
};
