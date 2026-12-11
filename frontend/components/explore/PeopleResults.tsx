import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import type { Author } from "@/lib/types";

export function PeopleResults({ people }: { people: Author[] }) {
  if (people.length === 0) return null;
  return (
    <section aria-label="People" className="mb-6">
      <p className="nb-caption mb-3 font-bold text-muted">
        {people.length} {people.length === 1 ? "person" : "people"}
      </p>
      <ul className="nb-card divide-y-[length:var(--stroke)] divide-ink">
        {people.map((p) => (
          <li key={p.id}>
            <Link href={`/profile/${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-grey-50">
              <Avatar author={p} size="sm" />
              <span className="min-w-0 truncate font-bold">{p.name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
