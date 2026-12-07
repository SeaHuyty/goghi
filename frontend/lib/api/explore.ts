import "server-only";
import { listPostsByIds, randomImages } from "./posts";
import { searchImages } from "./search";

/** One image in the Explore grid; it links to its post. */
export type ExploreTile = { id: string; post_id: string; url: string };

export async function getRandomTiles(): Promise<ExploreTile[]> {
  return (await randomImages(30)).map(({ id, post_id, url }) => ({ id, post_id, url }));
}

/** Images that match `query`, best first. Images whose post was deleted since indexing are left out. */
export async function searchTiles(query: string): Promise<ExploreTile[]> {
  const hits = await searchImages(query);
  const posts = await listPostsByIds([...new Set(hits.map((h) => h.post_id))]);
  const urls = new Map(posts.flatMap((p) => p.images.map((img) => [img.id, img.url] as const)));
  return hits.flatMap((h) => {
    const url = urls.get(h.image_id);
    return url ? [{ id: h.image_id, post_id: h.post_id, url }] : [];
  });
}
