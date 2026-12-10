import { Suspense } from "react";
import { Header } from "@/components/layout/Header";
import { MessageDock } from "@/components/messages/MessageDock";
import { MotionProviders } from "@/components/motion/Providers";
import { PostFlightProvider } from "@/components/feed/PostFlight";

/**
 * Logged-in area: header, smooth scrolling, motion settings, and the bottom-right corner dock
 * (Messages bubble + the toast that follows a new post).
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <MotionProviders>
      <PostFlightProvider
        dock={
          <Suspense fallback={null}>
            <MessageDock />
          </Suspense>
        }
      >
        <Header />
        {children}
      </PostFlightProvider>
    </MotionProviders>
  );
}
