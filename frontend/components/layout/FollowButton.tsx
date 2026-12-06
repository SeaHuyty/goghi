"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setFollowing } from "@/lib/api/actions";
import { UserCheckIcon, UserPlusIcon } from "@/components/ui/Icons";

/**
 * Follow / Following toggle. The new state shows right away (optimistic) and rolls back when
 * user-service refuses. `size="lg"` is the profile version with an icon.
 */
export function FollowButton({
  userId,
  name,
  initialFollowing = false,
  size = "sm",
}: {
  userId: string;
  name?: string;
  initialFollowing?: boolean;
  size?: "sm" | "lg";
}) {
  const [following, setFollowingState] = useState(initialFollowing);
  const [shown, setShown] = useOptimistic(following);
  const [failed, setFailed] = useState(false);
  const [, startTransition] = useTransition();

  function onClick() {
    const next = !shown;
    setFailed(false);
    startTransition(async () => {
      setShown(next);
      try {
        setFollowingState(await setFollowing(userId, next));
      } catch {
        setFailed(true);
      }
    });
  }

  const label = shown ? "Following" : "Follow";
  return (
    <span className="inline-flex shrink-0 flex-col items-end">
      <button
        type="button"
        onClick={onClick}
        aria-pressed={shown}
        aria-label={name ? `Follow ${name}` : "Follow"}
        className={
          size === "lg"
            ? `nb-btn px-3.5 py-2 text-xs ${shown ? "" : "nb-btn-ink"}`
            : `nb-btn shrink-0 px-3 py-1 text-[11px] ${shown ? "" : "nb-btn-ink"}`
        }
      >
        {size === "lg" && (shown ? <UserCheckIcon className="size-4" /> : <UserPlusIcon className="size-4" />)}
        {label}
        {size === "sm" && shown && <span aria-hidden> ✓</span>}
      </button>
      <span role="status" className="nb-caption text-[10px]">
        {failed ? "Didn't save. Try again" : ""}
      </span>
    </span>
  );
}
