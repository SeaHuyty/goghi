import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { FollowButton } from "@/components/layout/FollowButton";
import { MessageButton } from "@/components/profile/MessageButton";
import { ProfileHeader } from "@/components/profile/ProfileHeader";
import { ProfilePosts } from "@/components/profile/ProfilePosts";
import { getProfile } from "@/lib/api/feed";
import { getRelationship } from "@/lib/api/follows";
import { getCurrentUserId } from "@/lib/api/session";

export const metadata: Metadata = { title: "Profile · Goghi" };

// user-service answers 500 (not 404) for ids that aren't UUIDs, so check the shape first.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// params is request data, so it is awaited inside <Suspense>; the page shell still prerenders.
async function UserProfileLoader({ params }: { params: PageProps<"/profile/[id]">["params"] }) {
  const { id } = await params;
  await connection();
  const me = await getCurrentUserId();
  if (id === me) redirect("/profile");
  if (!UUID.test(id)) notFound();

  const [profile, relation] = await Promise.all([getProfile(id), getRelationship(me, id)]);
  if (!profile) notFound();
  const { user } = profile;

  return (
    <div className="flex flex-col gap-6">
      <ProfileHeader
        profile={profile}
        followsYou={relation.followsYou}
        actions={
          <>
            <MessageButton userId={user.id} name={user.name} />
            <FollowButton key={user.id} userId={user.id} name={user.name} initialFollowing={relation.following} size="lg" />
          </>
        }
      />
      <ProfilePosts posts={profile.posts} viewerId={me} ownerName={user.name} />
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

export default function UserProfilePage(props: PageProps<"/profile/[id]">) {
  return (
    <main id="main" className="mx-auto w-full max-w-3xl px-4 pb-28 pt-6 sm:pb-16">
      <Suspense fallback={<ProfileSkeleton />}>
        <UserProfileLoader params={props.params} />
      </Suspense>
    </main>
  );
}
