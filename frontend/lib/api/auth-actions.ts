"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ACCESS_COOKIE, AuthError, REFRESH_COOKIE, callAuth, sessionCookies, type Tokens } from "../auth/tokens";

/** Form state for useActionState: an error to show and the values to keep in the fields. */
export type AuthState = {
  error?: string;
  fields?: { name?: string; email?: string };
} | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Only redirect back to paths inside the app (never to another site). */
function safeNext(raw: FormDataEntryValue | null): string {
  const next = typeof raw === "string" ? raw : "";
  return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/feed";
}

/** Stores the access and refresh tokens from auth-service in httpOnly cookies. */
async function startSession(tokens: Tokens) {
  const jar = await cookies();
  for (const [name, value, options] of sessionCookies(tokens)) jar.set(name, value, options);
}

/** Shows auth-service's own message for 4xx (wrong password, email taken, too many attempts). */
function message(e: unknown, fallback: string): string {
  return e instanceof AuthError && e.status < 500 ? e.message : fallback;
}

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const fields = { name, email };

  if (name.length < 2 || name.length > 60) return { error: "Name must be 2 to 60 characters.", fields };
  if (!EMAIL.test(email)) return { error: "Enter a valid email address.", fields };
  if (password.length < 8 || password.length > 72) return { error: "Password must be 8 to 72 characters.", fields };

  try {
    await startSession(await callAuth<Tokens>("/auth/register", { name, email, password }));
  } catch (e) {
    if (e instanceof AuthError && e.status === 409) return { error: "That email already has an account. Log in instead.", fields };
    return { error: message(e, "Couldn't create your account. Try again in a moment."), fields };
  }
  redirect("/feed?welcome=1");
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const fields = { email };
  if (!email || !password) return { error: "Enter your email and password.", fields };

  try {
    await startSession(await callAuth<Tokens>("/auth/login", { email, password }));
  } catch (e) {
    if (e instanceof AuthError && e.status === 401) return { error: "Wrong email or password.", fields };
    return { error: message(e, "Couldn't log in. Try again in a moment."), fields };
  }
  redirect(safeNext(formData.get("next")));
}

/** Revokes the refresh token in auth-service, clears both cookies and goes to the landing page. */
export async function logout(): Promise<void> {
  const jar = await cookies();
  const refresh = jar.get(REFRESH_COOKIE)?.value;
  if (refresh) await callAuth("/auth/logout", { refresh_token: refresh }).catch(() => {});
  jar.delete(ACCESS_COOKIE);
  jar.delete(REFRESH_COOKIE);
  redirect("/");
}
