/** search-service rejects longer queries with 400. */
export const MAX_QUERY_LENGTH = 200;

/** The `q` search param, trimmed and cut to what search-service accepts. */
export function cleanQuery(raw: string | string[] | undefined | null): string {
  const q = (Array.isArray(raw) ? raw[0] : raw) ?? "";
  return q.trim().slice(0, MAX_QUERY_LENGTH);
}
