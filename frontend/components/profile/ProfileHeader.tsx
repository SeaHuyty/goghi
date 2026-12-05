import Image from "next/image";
import type { Profile } from "@/lib/types";
import { Avatar } from "@/components/ui/Avatar";
import { Asterisk, Flower, Sparkle, Starburst } from "@/components/ui/Shapes";
import { TitleBar } from "@/components/ui/Window";

export function ProfileHeader({ profile }: { profile: Profile }) {
  const { user, posts, follower_count, following_count } = profile;
  const stats = [
    { label: "Posts", value: posts.length },
    { label: "Followers", value: follower_count },
    { label: "Following", value: following_count },
  ];

  return (
    <section className="nb-card overflow-hidden">
      <TitleBar title="my_profile" tone="pink" />
      <div className="relative h-36 overflow-hidden border-b-[length:var(--stroke)] border-ink bg-retro-yellow sm:h-44">
        <Starburst className="nb-spin-slow absolute -left-6 -top-6 size-28" fill="var(--orange)" />
        <Flower className="absolute left-[38%] top-4 size-12 rotate-12" />
        <Sparkle className="absolute left-[24%] bottom-3 size-9" />
        <Asterisk className="absolute left-[55%] bottom-4 size-8 -rotate-12" />
        <Image
          src="/illustrations/selfie.svg"
          alt=""
          width={1024}
          height={768}
          className="absolute -bottom-3 right-2 h-40 w-auto sm:right-8 sm:h-52"
        />
      </div>

      <div className="px-6 pb-6">
        <div className="-mt-12 flex items-end justify-between gap-4 sm:-mt-14">
          <div className="relative z-10 rounded-full bg-card p-1">
            <Avatar author={user} size="xl" ring />
          </div>
          <button type="button" className="nb-btn nb-btn-pink relative z-10 px-4 py-2 text-sm">
            Edit profile
          </button>
        </div>

        <div className="mt-4 leading-tight">
          <h1 className="text-2xl sm:text-3xl">{user.name}</h1>
          {user.bio && <p className="mt-1.5 text-sm text-muted">{user.bio}</p>}
        </div>

        <dl className="mt-5 grid grid-cols-3 gap-3 text-center">
          {stats.map((s, i) => (
            <div
              key={s.label}
              className={`rounded-xl border-[length:var(--stroke)] border-ink py-3 leading-tight shadow-brut-sm ${
                ["bg-retro-cyan", "bg-retro-mint", "bg-retro-lilac"][i]
              }`}
            >
              <dd className="font-mono text-xl font-bold">{s.value.toLocaleString()}</dd>
              <dt className="text-xs font-bold uppercase tracking-wide">{s.label}</dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
