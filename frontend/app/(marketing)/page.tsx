import Link from "next/link";

// Placeholder: replaced by the poster/zine landing page.
export default function Landing() {
  return (
    <main id="main" className="mx-auto flex max-w-xl flex-1 flex-col items-center justify-center gap-4 p-8">
      <h1 className="font-display text-6xl font-bold uppercase">goghi</h1>
      <div className="flex gap-3">
        <Link href="/login" className="nb-btn px-5 py-2 text-xs">Log in</Link>
        <Link href="/signup" className="nb-btn nb-btn-primary px-5 py-2 text-xs">Join</Link>
      </div>
    </main>
  );
}
