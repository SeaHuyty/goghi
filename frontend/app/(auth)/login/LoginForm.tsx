"use client";

import Link from "next/link";
import { useActionState } from "react";
import { login } from "@/lib/api/auth-actions";
import { AuthCard, FormError } from "@/components/auth/AuthCard";
import { Field, PasswordField, Stagger, SubmitButton } from "@/components/auth/Fields";
import { MailIcon } from "@/components/ui/Icons";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(login, null);
  const errorId = state?.error ? "login-error" : undefined;

  return (
    <AuthCard title="Log in" result={state}>
      <form action={action} className="flex flex-col gap-4">
        <Stagger index={0}>
          <h1 className="m-0 text-3xl sm:text-4xl">Welcome back</h1>
          <p className="m-0 mt-1 text-grey-600">Log in to see what your friends posted.</p>
        </Stagger>
        <input type="hidden" name="next" value={next ?? "/feed"} />
        <Field
          index={1}
          label="Email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          icon={<MailIcon />}
          required
          defaultValue={state?.fields?.email}
          errorId={errorId}
        />
        <PasswordField index={2} label="Password" name="password" autoComplete="current-password" required errorId={errorId} />
        <FormError id="login-error" message={state?.error} />
        <Stagger index={3}>
          <SubmitButton pending={pending} label="Log in" pendingLabel="Logging in…" />
        </Stagger>
        <Stagger index={4} className="flex flex-col gap-3">
          <p className="nb-caption m-0 border-2 border-dashed border-ink px-3 py-2 text-center">
            Demo account: dara@goghi.dev · password123
          </p>
          <p className="m-0 text-center text-sm">
            New here?{" "}
            <Link href="/signup" className="font-bold underline decoration-2 underline-offset-4 hover:decoration-4">
              Create an account
            </Link>
          </p>
        </Stagger>
      </form>
    </AuthCard>
  );
}
