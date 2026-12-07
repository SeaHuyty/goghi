import Link from "next/link";
import type { ExploreTile } from "@/lib/api/explore";

/** Square photo tiles; each opens the post the photo belongs to. */
export function ImageGrid({ tiles }: { tiles: ExploreTile[] }) {
  return (
    <ul className="grid grid-cols-3 gap-2 sm:gap-3">
      {tiles.map((tile, i) => (
        <li key={tile.id}>
          <Link
            href={`/post/${tile.post_id}`}
            aria-label={`Open post with photo ${i + 1}`}
            className="group relative block aspect-square overflow-hidden border-[length:var(--stroke)] border-ink bg-grey-50 shadow-brut-sm transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 motion-reduce:transition-none"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- remote user-supplied URLs */}
            <img
              src={tile.url}
              alt=""
              loading={i < 9 ? "eager" : "lazy"}
              referrerPolicy="no-referrer"
              className="size-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
            />
          </Link>
        </li>
      ))}
    </ul>
  );
}
