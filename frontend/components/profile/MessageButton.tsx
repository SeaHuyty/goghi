"use client";

import { useFormStatus } from "react-dom";
import { messageUser } from "@/lib/api/actions";
import { MessageIcon } from "@/components/ui/Icons";
import { Asterisk } from "@/components/ui/shapes";

function Submit({ name }: { name: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} aria-busy={pending} aria-label={`Message ${name}`} className="nb-btn px-3 py-2 text-xs">
      {pending ? <Asterisk className="nb-spin size-4" /> : <MessageIcon className="size-4" />}
      <span className="hidden sm:inline">{pending ? "Opening…" : "Message"}</span>
    </button>
  );
}

/** Opens the conversation with this user (an existing one, or a new one) and goes to it. Works without JS too. */
export function MessageButton({ userId, name }: { userId: string; name: string }) {
  return (
    <form action={messageUser.bind(null, userId)}>
      <Submit name={name} />
    </form>
  );
}
