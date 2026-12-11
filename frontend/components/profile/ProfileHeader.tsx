import Link from "next/link";
import type { ReactNode } from "react";
import type { Profile, User } from "@/lib/types";
import { EditProfile } from "@/components/profile/EditProfile";
import { Avatar } from "@/components/ui/Avatar";
import { LogoutIcon, PlusIcon } from "@/components/ui/Icons";
import { logout } from "@/lib/api/auth-actions";
import { Asterisk, DotGrid, PerspectiveGrid, Rings, Sparkle, WireGlobe } from "@/components/ui/shapes";
import { Tag } from "@/components/ui/Label";
import { TitleBar } from "@/components/ui/Window";

/**
 * The viewer's own profile actions: edit profile, new post, and on phones log out.
 * On phones there is no avatar menu (the profile is a tab), so Log out lives here.
 */
function OwnActions({ user }: { user: User }) {
  return (
    <>
      <EditProfile user={user} />
      <form action={logout} className="sm:hidden">
        <button type="submit" className="nb-btn px-3 py-2 text-xs" aria-label="Log out">
          <LogoutIcon className="size-4" />
        </button>
      </form>
      <Link href="/feed#compose" className="nb-btn nb-btn-primary px-3.5 py-2 text-xs">
        <PlusIcon className="size-4" /> New post
      </Link>
    </>
  );
}

/**
 * Banner, avatar, name, bio and counts. Without `actions` it is the viewer's own profile;
 * someone else's profile passes Follow / Message buttons and whether they follow the viewer.
 */
export function ProfileHeader({
  profile,
  actions,
  followsYou = false,
}: {
  profile: Profile;
  actions?: ReactNode;
  followsYou?: boolean;
}) {
  const { user, posts, follower_count, following_count } = profile;
  const stats = [
    { label: "Posts", value: posts.length },
    { label: "Followers", value: follower_count },
    { label: "Following", value: following_count },
  ];
  const joined = new Date(user.created_at).toLocaleDateString("en-GB", { month: "short", year: "numeric" });

  return (
    <section className="nb-card overflow-hidden" aria-labelledby="profile-name">
      <TitleBar title={actions ? "profile" : "my profile"} code={user.id} />

      <div className="nb-ink relative h-36 overflow-hidden border-b-[length:var(--stroke)] border-ink sm:h-44" aria-hidden>
        <PerspectiveGrid className="absolute inset-x-0 bottom-0 h-20 w-full text-white/40 sm:h-24" />
        <WireGlobe className="absolute -top-6 right-6 size-32 text-white sm:right-14 sm:size-40" />
        <Rings count={4} className="absolute left-[42%] top-5 hidden size-14 text-white sm:block" />
        <Sparkle className="absolute left-[30%] top-6 size-7 text-white" />
        <Asterisk arms={3} className="nb-spin-slow absolute left-5 top-5 size-8 text-white" />
        <DotGrid cols={8} rows={3} fade className="absolute bottom-4 right-4 h-6 w-16 text-white" />
      </div>

      <div className="px-5 pb-5 sm:px-6 sm:pb-6">
        <div className="-mt-12 flex items-end justify-between gap-3 sm:-mt-14">
          <div className="relative z-10 rounded-full bg-card p-1">
            <Avatar author={user} size="xl" ring />
          </div>
          <div className="relative z-10 flex items-start gap-2">{actions ?? <OwnActions user={user} />}</div>
        </div>

        <div className="mt-4 leading-tight">
          <h1 id="profile-name" className="text-3xl leading-none sm:text-4xl">
            {user.name}
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-2">
            <span className="nb-caption font-bold text-muted">Joined {joined}</span>
            {followsYou && <Tag solid>Follows you</Tag>}
          </p>
          {user.bio && <p className="mt-3 max-w-prose text-sm">{user.bio}</p>}
        </div>

        <dl className="mt-5 grid grid-cols-3 border-[length:var(--stroke)] border-ink">
          {stats.map((s, i) => (
            <div
              key={s.label}
              className={`flex flex-col-reverse py-3 text-center leading-tight ${i === 0 ? "nb-ink" : "border-l-[length:var(--stroke)] border-ink"}`}
            >
              <dt className="nb-caption mt-1 font-bold">{s.label}</dt>
              <dd className="font-display text-2xl font-bold">{s.value.toLocaleString()}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
