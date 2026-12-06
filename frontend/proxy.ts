import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, REFRESH_COOKIE, callAuth, needsRefresh, sessionCookies, type Tokens } from "@/lib/auth/tokens";

const PUBLIC_PAGES = ["/login", "/register"];

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isPublic = PUBLIC_PAGES.includes(pathname);
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = request.cookies.get(REFRESH_COOKIE)?.value;

  if (!needsRefresh(access)) {
    return isPublic ? NextResponse.redirect(new URL("/", request.url)) : NextResponse.next();
  }

  if (refresh) {
    try {
      const tokens = await callAuth<Tokens>("/auth/refresh", { refresh_token: refresh });
      const cookies = sessionCookies(tokens);
      for (const [name, value] of cookies) request.cookies.set(name, value);

      const response = isPublic
        ? NextResponse.redirect(new URL("/", request.url))
        : NextResponse.next({ request: { headers: request.headers } });
      for (const [name, value, options] of cookies) response.cookies.set(name, value, options);
      return response;
    } catch {}
  }

  if (isPublic) return clearSession(NextResponse.next());
  if (pathname.startsWith("/api/")) {
    return clearSession(NextResponse.json({ error: "not signed in" }, { status: 401 }));
  }
  const login = new URL("/login", request.url);
  if (pathname !== "/") login.searchParams.set("next", pathname + search);
  return clearSession(NextResponse.redirect(login));
}

function clearSession(response: NextResponse) {
  response.cookies.delete(ACCESS_COOKIE);
  response.cookies.delete(REFRESH_COOKIE);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\.[\\w]+$).*)"],
};
