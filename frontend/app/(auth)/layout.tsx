import { MotionProviders } from "@/components/motion/Providers";
import { AuthPoster } from "@/components/auth/AuthPoster";

/**
 * Log in / sign up: black poster on the left (a banner on top on phones), form on the right.
 * The poster lives in the layout, so it stays put when switching between the two pages.
 */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <MotionProviders>
      <main id="main" className="flex min-h-dvh flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <AuthPoster />
        <div className="flex flex-1 items-start justify-center px-4 py-8 sm:px-8 sm:py-12 lg:items-center">{children}</div>
      </main>
    </MotionProviders>
  );
}
