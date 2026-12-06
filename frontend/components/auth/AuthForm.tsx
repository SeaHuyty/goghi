"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { login, register, type AuthFormState } from "@/lib/api/auth-actions";

const fieldClass = "nb-input h-11 w-full px-3.5 text-sm placeholder:text-muted focus:outline-none";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const [state, action, pending] = useActionState<AuthFormState, FormData>(mode === "login" ? login : register, {});
  const next = useSearchParams().get("next") ?? "";
  const isLogin = mode === "login";

  return (
    <form action={action} className="flex flex-col gap-4" noValidate={false}>
      {isLogin && <input type="hidden" name="next" value={next} />}

      {!isLogin && (
        <label className="flex flex-col gap-1.5">
          <span className="nb-caption font-bold">Name</span>
          <input name="name" required maxLength={100} autoComplete="name" defaultValue={state.name} className={fieldClass} />
        </label>
      )}

      <label className="flex flex-col gap-1.5">
        <span className="nb-caption font-bold">Email</span>
        <input
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={state.email}
          placeholder="you@example.com"
          className={fieldClass}
        />
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="nb-caption font-bold">Password</span>
        <input
          name="password"
          type="password"
          required
          minLength={isLogin ? undefined : 8}
          maxLength={72}
          autoComplete={isLogin ? "current-password" : "new-password"}
          className={fieldClass}
        />
        {!isLogin && <span className="text-xs text-muted">At least 8 characters.</span>}
      </label>

      <p aria-live="polite" className="text-sm font-bold empty:hidden">
        {state.error ? `✕ ${state.error}` : null}
      </p>

      <button type="submit" disabled={pending} className="nb-btn nb-btn-primary h-11 text-sm">
        {pending ? "…" : isLogin ? "Sign in" : "Create account"}
      </button>

      <p className="text-center text-sm text-muted">
        {isLogin ? "New to goghi? " : "Already have an account? "}
        <Link href={isLogin ? "/register" : "/login"} className="font-mono font-bold uppercase text-ink underline underline-offset-2">
          {isLogin ? "Create an account" : "Sign in"}
        </Link>
      </p>
    </form>
  );
}
