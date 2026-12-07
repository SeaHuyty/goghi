import "server-only";
import { SEARCH_SERVICE, request } from "./http";

export type SearchHit = { post_id: string; image_id: string; score: number };

/** Images that match the text, best first (at most 20). */
export async function searchImages(query: string): Promise<SearchHit[]> {
  const res = await request<{ results: SearchHit[] | null }>(SEARCH_SERVICE, `/search?q=${encodeURIComponent(query)}`);
  return res.results ?? [];
}
