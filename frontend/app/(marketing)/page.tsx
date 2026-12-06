import type { Metadata } from "next";
import { Suspense } from "react";
import { TopBar } from "@/components/landing/TopBar";
import { Hero } from "@/components/landing/Hero";
import { Ticker } from "@/components/landing/Ticker";
import { TickerTape, FALLBACK_TICKER } from "@/components/landing/TickerTape";
import { Features } from "@/components/landing/Features";
import { FinalCta } from "@/components/landing/FinalCta";
import { Footer } from "@/components/landing/Footer";

export const metadata: Metadata = {
  title: "Goghi: post. repost. play.",
  description: "A black-and-white photo zine for you and your friends: posts, reposts, songs and DMs.",
};

export default function Landing() {
  return (
    <>
      <TopBar />
      <main id="main" className="flex flex-1 flex-col overflow-x-clip">
        <Hero />
        {/* real recent posts are request data: they stream in; the static tape shows meanwhile */}
        <Suspense fallback={<TickerTape items={FALLBACK_TICKER} />}>
          <Ticker />
        </Suspense>
        <Features />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
