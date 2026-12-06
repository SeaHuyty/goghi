import Link from "next/link";
import { getSuggestions } from "@/lib/api/feed";
import { Avatar } from "@/components/ui/Avatar";
import { PlusIcon } from "@/components/ui/Icons";
import { Chevrons, PerspectiveGrid, Sparkle, WireGlobe } from "@/components/ui/shapes";
import { TitleBar } from "@/components/ui/Window";
import { FollowButton } from "./FollowButton";

/**
 * Sidebar on large screens. On smaller screens it is shown below the feed,
 * so people on phones can still find someone to follow.
 */
export async function Suggestions() {
  const people = await getSuggestions();

  return (
    <aside aria-labelledby="who-to-follow" className="w-full max-w-xl shrink-0 lg:w-72">
      <div className="flex flex-col gap-6 lg:sticky lg:top-24">
        <section className="nb-card overflow-hidden">
          <TitleBar title="who to follow" />
          <h2 id="who-to-follow" className="sr-only">
            Who to follow
          </h2>
          {people.length === 0 ? (
            <p className="p-4 text-sm text-muted">You’re following everyone who follows you. Nice!</p>
          ) : (
            <ul className="divide-y-2 divide-ink">
              {people.map((p) => (
                <li key={p.id} className="flex items-center gap-3 px-4 py-3">
                  <Link href={`/profile/${p.id}`} className="group flex min-w-0 flex-1 items-center gap-3">
                    <Avatar author={p} size="sm" />
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate text-sm font-bold group-hover:underline group-hover:decoration-2 group-hover:underline-offset-2">
                        {p.name}
                      </span>
                      <span className="nb-caption block text-[10px] text-muted">Follows you</span>
                    </span>
                  </Link>
                  <FollowButton userId={p.id} name={p.name} />
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Prompt to post: black card with wireframe decoration. Hidden on small screens (the composer is right above). */}
        <section className="nb-card nb-ink on-ink relative hidden overflow-hidden lg:block" aria-label="Share a moment">
          <PerspectiveGrid className="absolute inset-x-0 bottom-0 h-24 w-full text-white/35" />
          <WireGlobe className="absolute -right-8 -top-8 size-36 text-white/70" />
          <Sparkle className="absolute left-4 top-4 size-6" />
          <div className="relative flex flex-col gap-3 p-5 pt-14">
            <p className="font-display text-2xl font-bold uppercase leading-none">
              Share a<br />moment
            </p>
            <p className="text-sm text-grey-300">Your friends are waiting for your next post.</p>
            <Chevrons count={6} className="h-3 w-24 text-white" />
            <Link href="/feed#compose" className="nb-btn mt-1 self-start bg-white px-4 py-2 text-xs text-ink">
              <PlusIcon className="size-4" /> New post
            </Link>
          </div>
        </section>
      </div>
    </aside>
  );
}
