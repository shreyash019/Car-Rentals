/** A link with a search part. Empty values are left out. */
export function toSearchHref(path: string, search: Record<string, string | number>): string {
  const entries = Object.entries(search).filter(([, value]) => value !== "");
  const query = new URLSearchParams(entries.map(([name, value]) => [name, String(value)])).toString();
  return query ? `${path}?${query}` : path;
}
