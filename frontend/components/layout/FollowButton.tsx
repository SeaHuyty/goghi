"use client";

import { useState, useTransition } from "react";
import { followUser } from "@/lib/api/actions";

export function FollowButton({ userId }: { userId: string }) {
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
      className={`nb-btn px-3 py-1 text-xs ${following ? "bg-paper text-muted" : "nb-btn-cyan"}`}
    >
      {following ? "Following ✓" : "Follow"}
    </button>
  );
}
