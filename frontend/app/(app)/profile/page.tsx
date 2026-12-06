import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { ProfilePosts } from "@/components/profile/ProfilePosts";
import { ProfileHeader } from "@/components/profile/ProfileHeader";
import { getProfile } from "@/lib/api/feed";
import { getCurrentUserId } from "@/lib/api/session";

async function ProfileLoader() {
  await connection();
  const me = await getCurrentUserId();
  const profile = await getProfile(me);
  if (!profile) notFound();

  return (
    <div className="flex flex-col gap-6">
      <ProfileHeader profile={profile} />
      <ProfilePosts posts={profile.posts} viewerId={me} />
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading profile">
      <div className="nb-skeleton h-80" />
      <div className="grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="nb-skeleton aspect-square" />
        ))}
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <>
      <main id="main" className="mx-auto w-full max-w-3xl px-4 pb-28 pt-6 sm:pb-16">
        <Suspense fallback={<ProfileSkeleton />}>
          <ProfileLoader />
        </Suspense>
      </main>
    </>
  );
}
