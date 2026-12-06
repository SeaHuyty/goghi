"use client";

import { useActionState } from "react";
import { login } from "@/lib/api/auth-actions";

// Placeholder form: the styled version replaces it; keep the field names and the hidden "next".
export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(login, null);
  return (
    <form action={action} className="nb-card flex w-full max-w-sm flex-col gap-3 p-5">
      <input type="hidden" name="next" value={next ?? "/feed"} />
      <input name="email" type="email" required placeholder="Email" defaultValue={state?.fields?.email} className="nb-input px-4 py-2" />
      <input name="password" type="password" required placeholder="Password" className="nb-input px-4 py-2" />
      {state?.error && <p role="alert">{state.error}</p>}
      <button disabled={pending} className="nb-btn nb-btn-primary py-2 text-xs">Log in</button>
    </form>
  );
}
