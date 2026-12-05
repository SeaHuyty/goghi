import Image from "next/image";
import { getSuggestions } from "@/lib/api/feed";
import { Avatar } from "@/components/ui/Avatar";
import { Sparkle, Starburst } from "@/components/ui/Shapes";
import { TitleBar } from "@/components/ui/Window";
import { FollowButton } from "./FollowButton";

export async function Suggestions() {
  const people = await getSuggestions();

  return (
    <aside aria-label="Who to follow" className="hidden w-72 shrink-0 lg:block">
      <div className="sticky top-24 flex flex-col gap-6">
        <div className="nb-card overflow-hidden">
          <TitleBar title="who_to_follow" tone="mint" />
          <h2 className="sr-only">Who to follow</h2>
          {people.length === 0 ? (
            <p className="p-4 text-sm text-muted">You’re following everyone who follows you. Nice!</p>
          ) : (
            <ul className="flex flex-col gap-4 p-4">
              {people.map((p) => (
                <li key={p.id} className="flex items-center gap-3">
                  <Avatar author={p} size="sm" />
                  <p className="min-w-0 flex-1 truncate text-sm font-bold">{p.name}</p>
                  <FollowButton userId={p.id} />
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="nb-card relative overflow-hidden bg-retro-pink">
          <TitleBar title="good_vibes.gif" tone="paper" />
          <Starburst className="nb-spin-slow absolute -left-5 top-12 size-20" />
          <Sparkle className="absolute right-3 top-12 size-8" />
          <Image src="/illustrations/meditating.svg" alt="" width={1024} height={768} className="relative h-auto w-full" />
          <p className="border-t-[length:var(--stroke)] border-ink bg-card px-4 py-3 text-sm font-bold">
            Share a moment today. Your friends are waiting!
          </p>
        </div>
      </div>
    </aside>
  );
}
