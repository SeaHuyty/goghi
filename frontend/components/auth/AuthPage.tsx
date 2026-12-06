import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/ui/Logo";
import { PageHeading } from "@/components/ui/PageHeading";
import { Window } from "@/components/ui/Window";
import { AuthForm } from "./AuthForm";

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const isLogin = mode === "login";
  return (
    <main id="main" className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
      <Link href="/login" className="mb-6 flex items-center gap-2.5 self-center" aria-label="goghi">
        <Logo size={40} />
        <span className="nb-ink px-2 py-0.5 font-display text-2xl font-bold uppercase tracking-wide">goghi</span>
      </Link>
      <PageHeading
        index={isLogin ? "00" : "01"}
        title={isLogin ? "Sign in" : "Join goghi"}
        caption={isLogin ? "Welcome back" : "Share moments with the people you follow"}
      />
      <Window title={isLogin ? "login" : "new account"}>
        <Suspense fallback={null}>
          <AuthForm mode={mode} />
        </Suspense>
      </Window>
      {isLogin && (
        <p className="nb-caption mt-4 text-center text-muted">
          Demo account: dara@goghi.dev / password123
        </p>
      )}
    </main>
  );
}
