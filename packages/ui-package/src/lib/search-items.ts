type Searchable = { label: string; description?: string };

/** Lower case, without accents or signs, e.g. "Sector-29" and "sector 29" are the same. */
export const toSearchText = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** 0 is the best. Every word has to be somewhere in the label or the description. */
function rank({ label, description = "" }: Searchable, query: string): number | undefined {
  const name = toSearchText(label);
  if (name.startsWith(query)) return 0;
  if (` ${name}`.includes(` ${query}`)) return 1;
  if (name.includes(query)) return 2;
  const all = ` ${name} ${toSearchText(description)}`;
  return query.split(" ").every((word) => all.includes(` ${word}`)) ? 3 : undefined;
}

/** Items that match, the best first. Items that match equally well keep their order. */
export function searchItems<T extends Searchable>(items: T[], text: string): T[] {
  const query = toSearchText(text);
  if (!query) return items;
  return items
    .flatMap((item) => {
      const place = rank(item, query);
      return place === undefined ? [] : [{ item, place }];
    })
    .sort((a, b) => a.place - b.place)
    .map(({ item }) => item);
}
