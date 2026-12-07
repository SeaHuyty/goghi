import { deezerPreviewUrl } from "@/lib/api/music-meta";

/**
 * A Deezer track's 30-second preview. Deezer signs preview links for a short time only, so posts store
 * this path and every play is redirected to a freshly signed file.
 */
export async function GET(_req: Request, ctx: RouteContext<"/api/music/preview/deezer/[id]">) {
  const { id } = await ctx.params;
  const url = await deezerPreviewUrl(id);
  if (!url) return new Response("No preview", { status: 404 });
  return new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "private, max-age=300" } });
}
