import type { Metadata, Viewport } from "next";
import { Chakra_Petch, Kantumruy_Pro, Space_Grotesk, Space_Mono } from "next/font/google";
import "./globals.css";

const grotesk = Space_Grotesk({ variable: "--font-grotesk", subsets: ["latin"], display: "swap" });
const display = Chakra_Petch({ variable: "--font-display-face", weight: ["500", "700"], subsets: ["latin"], display: "swap" });
const mono = Space_Mono({ variable: "--font-retro-mono", weight: ["400", "700"], subsets: ["latin"], display: "swap" });
const kantumruy = Kantumruy_Pro({
  variable: "--font-kantumruy",
  subsets: ["khmer", "latin"],
  weight: "variable",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Goghi",
  description: "Share moments with the people you follow.",
};

export const viewport: Viewport = {
  themeColor: "#000000",
  // lets env(safe-area-inset-bottom) report the iPhone home-indicator area (the tab bar floats above it)
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${grotesk.variable} ${display.variable} ${mono.variable} ${kantumruy.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <a
          href="#main"
          className="nb-btn nb-btn-primary fixed left-3 top-3 z-50 -translate-y-24 px-4 py-2 text-xs focus:translate-y-0"
        >
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
