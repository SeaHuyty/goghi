import { Suspense } from "react";
import { LoginForm } from "./LoginForm";

// Reading ?next= is request data, so it stays inside Suspense; the form itself prerenders.
async function LoginWithNext({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { next } = await searchParams;
  return <LoginForm next={typeof next === "string" ? next : undefined} />;
}

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <main id="main" className="flex flex-1 items-center justify-center p-6">
      <Suspense fallback={<LoginForm />}>
        <LoginWithNext searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}
