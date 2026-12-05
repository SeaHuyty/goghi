import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { PostGrid } from "@/components/profile/PostGrid";
import { ProfileHeader } from "@/components/profile/ProfileHeader";
import { getProfile } from "@/lib/api/feed";
import { getCurrentUserId } from "@/lib/api/session";

async function ProfileLoader() {
  await connection();
  const profile = await getProfile(await getCurrentUserId());
  if (!profile) notFound();

  return (
    <div className="flex flex-col gap-6">
      <ProfileHeader profile={profile} />
      <section aria-labelledby="profile-posts">
        <h2 id="profile-posts" className="mb-3 flex items-center gap-3 text-lg">
          Posts
          <span className="nb-tag text-muted">{profile.posts.length}</span>
          <span className="h-[3px] flex-1 bg-ink" aria-hidden />
        </h2>
        <PostGrid posts={profile.posts} />
      </section>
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
      <Header />
      <main id="main" className="mx-auto w-full max-w-3xl px-4 pb-28 pt-6 sm:pb-16">
        <Suspense fallback={<ProfileSkeleton />}>
          <ProfileLoader />
        </Suspense>
      </main>
    </>
  );
}
