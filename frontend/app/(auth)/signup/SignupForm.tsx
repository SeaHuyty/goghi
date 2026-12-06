"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { signup } from "@/lib/api/auth-actions";
import { AuthCard, FormError } from "@/components/auth/AuthCard";
import { Field, PasswordField, Stagger, SubmitButton } from "@/components/auth/Fields";
import { MailIcon, UserIcon } from "@/components/ui/Icons";

/** Rubber stamp slammed onto the card while the account is being created. */
function WelcomeStamp({ show }: { show: boolean }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0 grid place-items-center bg-white/60"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.span
            initial={{ scale: 2.4, rotate: -24, opacity: 0 }}
            animate={{ scale: 1, rotate: -12, opacity: 1 }}
            transition={{ type: "spring", stiffness: 500, damping: 18, delay: 0.25 }}
            className="border-[6px] border-double border-ink bg-white px-5 py-2 font-display text-4xl font-bold uppercase tracking-widest text-ink sm:text-5xl"
          >
            Welcome
          </motion.span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function SignupForm() {
  const [state, action, pending] = useActionState(signup, null);
  const errorId = state?.error ? "signup-error" : undefined;

  return (
    <AuthCard title="New account" result={state} overlay={<WelcomeStamp show={pending} />}>
      <form action={action} className="flex flex-col gap-4">
        <Stagger index={0}>
          <h1 className="m-0 text-3xl sm:text-4xl">Join goghi</h1>
          <p className="m-0 mt-1 text-grey-600">Make an account, follow your friends, post something.</p>
        </Stagger>
        <Field
          index={1}
          label="Name"
          name="name"
          autoComplete="name"
          icon={<UserIcon />}
          required
          minLength={2}
          maxLength={60}
          defaultValue={state?.fields?.name}
          errorId={errorId}
        />
        <Field
          index={2}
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
        <PasswordField
          index={3}
          label="Password"
          name="password"
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={72}
          hint="min 8 characters"
          errorId={errorId}
        />
        <FormError id="signup-error" message={state?.error} />
        <Stagger index={4}>
          <SubmitButton pending={pending} label="Create account" pendingLabel="Creating…" />
        </Stagger>
        <Stagger index={5}>
          <p className="m-0 text-center text-sm">
            Already have an account?{" "}
            <Link href="/login" className="font-bold underline decoration-2 underline-offset-4 hover:decoration-4">
              Log in
            </Link>
          </p>
        </Stagger>
      </form>
    </AuthCard>
  );
}
