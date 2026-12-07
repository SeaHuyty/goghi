import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ACCESS_COOKIE } from "../auth/tokens";

export const POST_SERVICE = process.env.POST_SERVICE_URL ?? "http://localhost:8081";
export const USER_SERVICE = process.env.USER_SERVICE_URL ?? "http://localhost:8082";
export const MESSAGE_SERVICE = process.env.MESSAGE_SERVICE_URL ?? "http://localhost:8083";
export const NOTIFICATION_SERVICE = process.env.NOTIFICATION_SERVICE_URL ?? "http://localhost:8085";
export const SEARCH_SERVICE = process.env.SEARCH_SERVICE_URL ?? "http://localhost:8086";

export async function authHeader(): Promise<Record<string, string>> {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function onUnauthorized(status: number) {
  if (status === 401) redirect("/login");
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

type Options = { method?: string; body?: unknown };

export async function request<T>(base: string, path: string, { method = "GET", body }: Options = {}): Promise<T> {
  const res = await fetch(`${base}${path}`, {
    method,
    cache: "no-store",
    headers: {
      ...(await authHeader()),
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!res.ok) {
    onUnauthorized(res.status);
    let message = res.statusText;
    try {
      message = (await res.json()).error ?? message;
    } catch {}
    throw new ApiError(res.status, message);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}
