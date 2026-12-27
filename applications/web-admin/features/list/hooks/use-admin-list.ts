import type { FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { adminFilterSchema, toAdminPage } from "@car-rentals/core";
import { toLoadable, toSearchHref, useScrollToList } from "@car-rentals/web-kit";

type Option = { value: string; label: string };
type Source<T> = {
  queryKey: string[];
  load: () => Promise<T[]>;
  /** Of the page, for its links. */
  path: string;
  /** Empty when the list has no filter. */
  options: Option[];
};

/** Reads the search field of a form. */
export function readSearch(event: FormEvent<HTMLFormElement>): string {
  event.preventDefault();
  const q = new FormData(event.currentTarget).get("q");
  return typeof q === "string" ? q.trim() : "";
}

/** A list with a search, a filter and pages. All three are in the link. */
export function useAdminList<T extends { groups: string[]; search: string }>({ queryKey, load, path, options }: Source<T>) {
  const router = useRouter();
  const filters = adminFilterSchema.parse(Object.fromEntries(useSearchParams()));
  const listRef = useScrollToList(filters.page);
  const rows = toLoadable(useQuery({ queryKey: ["admin", ...queryKey], queryFn: load }));
  if (rows.status !== "READY") return rows;

  const { q } = filters;
  // Something else in the link means no filter.
  const show = options.some((o) => o.value === filters.show) ? filters.show : "";
  const { items, ...page } = toAdminPage(rows.data, { ...filters, show });
  // The page is left out: another search or filter starts at page 1.
  const change = (next: { q?: string; show?: string }) => router.replace(toSearchHref(path, { q, show, ...next }), { scroll: false });
  return {
    status: "READY",
    items,
    frame: {
      listRef,
      ...page,
      q,
      onSearch: (event: FormEvent<HTMLFormElement>) => change({ q: readSearch(event) }),
      show,
      options,
      onShow: (value: string) => change({ show: value }),
      clearHref: path,
      isFiltered: q !== "" || show !== "",
      getPageHref: (number: number) => toSearchHref(path, { q, show, page: number === 1 ? "" : number }),
    },
  } as const;
}
type Ready = Extract<ReturnType<typeof useAdminList>, { status: "READY" }>;
export type ListFrame = Ready["frame"];
