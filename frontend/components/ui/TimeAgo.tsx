import { timeAgo } from "@/lib/time";

/**
 * Relative time ("3h ago") with the full date in a tooltip and in `dateTime`.
 * Server and client clocks can differ by a little, so hydration warnings are suppressed here.
 */
export function TimeAgo({ iso, short = false, className = "" }: { iso: string; short?: boolean; className?: string }) {
  const rel = timeAgo(iso);
  const text = short || rel === "now" ? rel : `${rel} ago`;
  const full = new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
  return (
    <time dateTime={iso} title={full} className={`font-mono ${className}`} suppressHydrationWarning>
      {text}
    </time>
  );
}
