import type { NextRequest } from "next/server";
import { ApiError } from "@/lib/api/http";
import { listMessages, markRead } from "@/lib/api/messages";
import { getCurrentUserId } from "@/lib/api/session";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const after = req.nextUrl.searchParams.get("after") ?? undefined;
  const me = await getCurrentUserId();

  try {
    const messages = await listMessages(id, me, after);
    
    if (messages.some((m) => m.sender_id !== me && !m.read_at)) await markRead(id, me);
    return Response.json(messages);
  } catch (e) {
    if (e instanceof ApiError) return Response.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
