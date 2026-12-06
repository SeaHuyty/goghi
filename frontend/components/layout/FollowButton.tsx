"use client";

import { useState, useTransition } from "react";
import { followUser } from "@/lib/api/actions";

export function FollowButton({ userId, name }: { userId: string; name?: string }) {
  const [following, setFollowing] = useState(false);
  const [pending, startTransition] = useTransition();

  function onClick() {
    if (following || pending) return;
    setFollowing(true); // optimistic
    startTransition(async () => {
      try {
        await followUser(userId);
      } catch {
        setFollowing(false);
      }
    });
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={following}
      aria-label={name ? `Follow ${name}` : undefined}
      className={`nb-btn shrink-0 px-3 py-1 text-[11px] ${following ? "" : "nb-btn-ink"}`}
    >
      {following ? "Following ✓" : "Follow"}
    </button>
  );
}
