import { Header } from "@/components/layout/Header";
import { MotionProviders } from "@/components/motion/Providers";

/** Logged-in area: header, smooth scrolling and motion settings. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <MotionProviders>
      <Header />
      {children}
    </MotionProviders>
  );
}
