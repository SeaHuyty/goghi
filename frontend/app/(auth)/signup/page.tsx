"use client";

import { useActionState } from "react";
import { signup } from "@/lib/api/auth-actions";

// Placeholder form: the styled version replaces it; keep the field names.
export default function SignupPage() {
  const [state, action, pending] = useActionState(signup, null);
  return (
    <main id="main" className="flex flex-1 items-center justify-center p-6">
      <form action={action} className="nb-card flex w-full max-w-sm flex-col gap-3 p-5">
        <input name="name" required placeholder="Name" defaultValue={state?.fields?.name} className="nb-input px-4 py-2" />
        <input name="email" type="email" required placeholder="Email" defaultValue={state?.fields?.email} className="nb-input px-4 py-2" />
        <input name="password" type="password" required minLength={8} placeholder="Password" className="nb-input px-4 py-2" />
        {state?.error && <p role="alert">{state.error}</p>}
        <button disabled={pending} className="nb-btn nb-btn-primary py-2 text-xs">Create account</button>
      </form>
    </main>
  );
}
