"use client";

import { useState, useTransition } from "react";
import { removePost } from "@/lib/api/actions";
import { MoreIcon } from "@/components/ui/Icons";
import { menuItem, menuPanel, useMenu } from "./useMenu";

/** The "…" menu on a post: copy its link, and delete it when it is the viewer's own post. */
export function PostMenu({
  postId,
  authorName,
  canDelete,
  onDeleted,
}: {
  postId: string;
  authorName: string;
  canDelete: boolean;
  onDeleted: () => void;
}) {
  const { open, toggle, close, menuId, rootRef, triggerRef, menuRef } = useMenu();
  const [status, setStatus] = useState("");
  const [pending, startTransition] = useTransition();

  async function copyLink() {
    close(true);
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/post/${postId}`);
      setStatus("Link copied");
    } catch {
      setStatus("Couldn’t copy the link");
    }
    setTimeout(() => setStatus(""), 1800);
  }

  function remove() {
    close(true);
    if (!window.confirm("Delete this post? This can’t be undone.")) return;
    startTransition(async () => {
      try {
        await removePost(postId);
        onDeleted();
      } catch {
        setStatus("Couldn’t delete the post");
        setTimeout(() => setStatus(""), 2400);
      }
    });
  }

  return (
    <div ref={rootRef} className="relative flex items-center gap-2">
      <span aria-live="polite" className="nb-caption font-bold empty:hidden">
        {pending ? "Deleting…" : status}
      </span>
      <button
        type="button"
        ref={triggerRef}
        onClick={toggle}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`More options for ${authorName}’s post`}
        disabled={pending}
        className="nb-btn size-9 shrink-0"
      >
        <MoreIcon className="size-[18px]" />
      </button>
      {open && (
        <div ref={menuRef} id={menuId} role="menu" aria-label="Post options" className={`${menuPanel} right-0 top-full`}>
          <button type="button" role="menuitem" onClick={copyLink} className={menuItem}>
            Copy link
          </button>
          {canDelete && (
            <button type="button" role="menuitem" onClick={remove} className={menuItem}>
              Delete post
            </button>
          )}
        </div>
      )}
    </div>
  );
}
