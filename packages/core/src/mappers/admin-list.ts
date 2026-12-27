import type { AdminFilters } from "../forms/admin";
import { toPage, type PageView } from "./page";

const PAGE_SIZE = 10;

/** `groups`: values of the filter that show this row. `search`: text that can be found. */
type Listed = { groups: string[]; search: string };

const normal = (text: string) => text.toLowerCase().replace(/\s+/g, " ");

/** Every word must be there, in any order. */
export function matches(search: string, q: string): boolean {
  const text = normal(search);
  return normal(q).split(" ").every((word) => text.includes(word));
}

export function toAdminPage<T extends Listed>(rows: T[], { q, show, page }: AdminFilters): PageView<T> {
  return toPage(
    rows.filter((row) => (!show || row.groups.includes(show)) && matches(row.search, q)),
    page,
    PAGE_SIZE,
  );
}
