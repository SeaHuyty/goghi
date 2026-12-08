import { ApiError } from "@/lib/api/http";
import { getInbox } from "@/lib/api/messages";
import { getCurrentUserId } from "@/lib/api/session";

/** The signed-in user's inbox, for the message dock that floats on every page. */
export async function GET() {
  const me = await getCurrentUserId();
  try {
    return Response.json({ me, conversations: await getInbox(me) });
  } catch (e) {
    if (e instanceof ApiError) return Response.json({ error: e.message }, { status: e.status });
    throw e;
  }
}
