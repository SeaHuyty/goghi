import Image from "next/image";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Window } from "@/components/ui/Window";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="mx-auto grid w-full max-w-md flex-1 place-items-center px-4 pb-28 pt-10">
        <Window title="404.exe" tone="lilac" className="w-full" bodyClassName="p-6 text-center">
          <Image src="/illustrations/levitate.svg" alt="" width={1024} height={768} className="mx-auto h-40 w-auto" />
          <h1 className="mt-2 text-2xl uppercase">Page not found</h1>
          <p className="mt-1 text-sm text-muted">This post or page floated away.</p>
          <Link href="/" className="nb-btn nb-btn-primary mt-5 px-5 py-2.5 uppercase tracking-wide">
            Back to the feed
          </Link>
        </Window>
      </main>
    </>
  );
}
