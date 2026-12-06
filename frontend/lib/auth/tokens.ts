export const ACCESS_COOKIE = "goghi_access";
export const REFRESH_COOKIE = "goghi_refresh";

export const AUTH_SERVICE = process.env.AUTH_SERVICE_URL ?? "http://localhost:8084";

export type Tokens = {
  access_token: string;
  access_expires_at: string;
  refresh_token: string;
  refresh_expires_at: string;
  user_id: string;
};

type CookieOptions = {
  httpOnly: true;
  secure: boolean;
  sameSite: "lax";
  path: "/";
  expires: Date;
};

const secure = process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE !== "false" : process.env.NODE_ENV === "production";

export function sessionCookies(t: Tokens): [string, string, CookieOptions][] {
  const opts = (expires: string): CookieOptions => ({
    httpOnly: true,
    secure,
    sameSite: "lax",
    path: "/",
    expires: new Date(expires),
  });
  return [
    [ACCESS_COOKIE, t.access_token, opts(t.access_expires_at)],
    [REFRESH_COOKIE, t.refresh_token, opts(t.refresh_expires_at)],
  ];
}

export function readAccessToken(token: string | undefined): { userId: string; expiresAt: number } | null {
  if (!token) return null;
  const payload = token.split(".")[1];
  if (!payload) return null;
  try {
    const json = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    if (typeof json.sub !== "string" || typeof json.exp !== "number") return null;
    return { userId: json.sub, expiresAt: json.exp * 1000 };
  } catch {
    return null;
  }
}

export function needsRefresh(token: string | undefined, now = Date.now()): boolean {
  const claims = readAccessToken(token);
  return !claims || claims.expiresAt - now < 30_000;
}

export class AuthError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function callAuth<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${AUTH_SERVICE}${path}`, {
    method: "POST",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    let message = res.statusText;
    try {
      message = (await res.json()).error ?? message;
    } catch {}
    throw new AuthError(res.status, message);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}
