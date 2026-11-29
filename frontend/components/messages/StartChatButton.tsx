"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { startConversation } from "@/lib/api/actions";

export function StartChatButton({ userId }: { userId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  function onClick() {
    if (pending) return;
    setFailed(false);
    startTransition(async () => {
      try {
        const id = await startConversation(userId);
        router.push(`/messages/${id}`);
      } catch {
        setFailed(true);
      }
    });
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className="rounded-full bg-foreground px-3.5 py-1.5 text-xs font-semibold text-background transition-opacity hover:opacity-80 disabled:opacity-40"
    >
      {pending ? "Opening…" : failed ? "Try again" : "Message"}
    </button>
  );
}
