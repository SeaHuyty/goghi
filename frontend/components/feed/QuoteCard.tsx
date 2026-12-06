import Link from "next/link";
import { Asterisk, Sparkle } from "@/components/ui/shapes";

/** Short posts are set huge, long ones at a readable size. */
function sizeFor(text: string) {
  const n = text.length;
  if (n <= 40) return "text-4xl sm:text-5xl leading-[1.05]";
  if (n <= 90) return "text-3xl sm:text-4xl leading-tight";
  if (n <= 180) return "text-2xl sm:text-[1.75rem] leading-snug";
  if (n <= 320) return "text-xl leading-snug";
  return "text-base font-sans font-medium leading-relaxed sm:text-lg";
}

function Divider() {
  return (
    <span className="flex items-center gap-3" aria-hidden>
      <span className="h-[3px] flex-1 bg-ink" />
      <Sparkle className="size-3.5" />
      <Asterisk className="size-5" />
      <Sparkle className="size-3.5" />
      <span className="h-[3px] flex-1 bg-ink" />
    </span>
  );
}

/** A text-only post set as display type, with room above and below. */
export function QuoteCard({ text, href }: { text: string; href?: string }) {
  const body = (
    <p className={`whitespace-pre-line break-words font-display font-bold ${sizeFor(text)}`}>{text}</p>
  );
  return (
    <div className="flex flex-col gap-6 border-y-[length:var(--stroke)] border-ink px-6 py-10">
      <span className="font-display text-6xl font-bold leading-[0.5]" aria-hidden>
        “
      </span>
      {href ? (
        <Link href={href} className="block decoration-[3px] underline-offset-[6px] hover:underline">
          {body}
        </Link>
      ) : (
        body
      )}
      <Divider />
    </div>
  );
}
