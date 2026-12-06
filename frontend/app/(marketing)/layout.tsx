import { MotionProviders } from "@/components/motion/Providers";
import "./landing.css";

/** Public landing page: smooth scrolling and motion settings, no app header. */
export default function MarketingLayout({ children }: LayoutProps<"/">) {
  return <MotionProviders>{children}</MotionProviders>;
}
