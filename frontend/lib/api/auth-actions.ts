"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ACCESS_COOKIE, AuthError, REFRESH_COOKIE, callAuth, sessionCookies, type Tokens } from "../auth/tokens";

export type AuthFormState = { error?: string; email?: string; name?: string };

function safeNext(raw: FormDataEntryValue | null): string {
  const next = typeof raw === "string" ? raw : "";
  return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/";
}

async function startSession(tokens: Tokens) {
  const jar = await cookies();
  for (const [name, value, options] of sessionCookies(tokens)) jar.set(name, value, options);
}

function message(e: unknown, fallback: string): string {
  if (e instanceof AuthError && e.status < 500) return e.message;
  return fallback;
}

export async function login(_: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password.", email };
  try {
    await startSession(await callAuth<Tokens>("/auth/login", { email, password }));
  } catch (e) {
    return { error: message(e, "Couldn't sign in right now. Try again."), email };
  }
  redirect(safeNext(form.get("next")));
}

export async function register(_: AuthFormState, form: FormData): Promise<AuthFormState> {
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  if (!name || !email || !password) return { error: "Fill in every field.", email, name };
  try {
    await startSession(await callAuth<Tokens>("/auth/register", { name, email, password }));
  } catch (e) {
    return { error: message(e, "Couldn't create your account right now. Try again."), email, name };
  }
  redirect("/");
}

export async function logout() {
  const jar = await cookies();
  const refresh = jar.get(REFRESH_COOKIE)?.value;
  if (refresh) {
    await callAuth("/auth/logout", { refresh_token: refresh }).catch(() => {});
  }
  jar.delete(ACCESS_COOKIE);
  jar.delete(REFRESH_COOKIE);
  redirect("/login");
}
