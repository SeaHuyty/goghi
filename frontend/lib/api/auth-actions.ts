"use server";

import { redirect } from "next/navigation";
import { createSession, deleteSession } from "../auth/session";
import { ApiError, USER_SERVICE, request } from "./http";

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

export async function signup(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const fields = { name, email };

  if (name.length < 2 || name.length > 60) return { error: "Name must be 2 to 60 characters.", fields };
  if (!EMAIL.test(email)) return { error: "Enter a valid email address.", fields };
  if (password.length < 8 || password.length > 72) return { error: "Password must be 8 to 72 characters.", fields };

  let userId: string;
  try {
    const user = await request<{ id: string }>(USER_SERVICE, "/users", {
      method: "POST",
      body: { name, email, password },
    });
    userId = user.id;
  } catch (e) {
    if (e instanceof ApiError && e.status === 409) return { error: "That email already has an account. Log in instead.", fields };
    return { error: "Couldn't create your account. Try again in a moment.", fields };
  }
  await createSession(userId);
  redirect("/feed?welcome=1");
}

export async function login(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const fields = { email };
  if (!email || !password) return { error: "Enter your email and password.", fields };

  let userId: string;
  try {
    const user = await request<{ id: string }>(USER_SERVICE, "/auth/login", {
      method: "POST",
      body: { email, password },
    });
    userId = user.id;
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return { error: "Wrong email or password.", fields };
    return { error: "Couldn't log in. Try again in a moment.", fields };
  }
  await createSession(userId);
  redirect(safeNext(formData.get("next")));
}

export async function logout(): Promise<void> {
  await deleteSession();
  redirect("/");
}
