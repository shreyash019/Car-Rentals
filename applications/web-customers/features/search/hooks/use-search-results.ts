"use client";

import { useSearchParams } from "next/navigation";
import { skipToken, useQuery } from "@tanstack/react-query";
import { toLoadable, type Loadable } from "@car-rentals/web-kit";
import { readForm, type SearchMode } from "./search-modes";

/**
 * PROMPT: nobody has searched yet.
 * CHECK: the link is incomplete, or can't be used any more.
 */
export type SearchResults<Result> = { status: "PROMPT" } | { status: "CHECK" } | Loadable<Result>;

type Find<Search, Result> = {
  /** null = this search can't be used. */
  find: (search: Search) => Promise<Result | null>;
  /** What to show before anyone has searched. Leave it out to ask for a search first. */
  findAll?: () => Promise<Result | null>;
  /** The results hold prices that can be used once. Load new ones on every visit, never show earlier ones. */
  isUsedOnce?: boolean;
};

/** All results of one search page. */
export const searchKey = (path: string) => ["search", path];

/** The link is the search: results always belong to what is in the address bar. */
export function useSearchResults<Form extends Record<string, string>, Search, Result>(
  { path, empty, parse }: SearchMode<Form, Search>,
  { find, findAll, isUsedOnce }: Find<Search, Result>,
): SearchResults<Result> {
  const params = useSearchParams();
  const hasSearch = Object.keys(empty).some((name) => params.has(name));
  const search = hasSearch ? parse(readForm(params, empty)) : undefined;
  const load = search ? () => find(search) : hasSearch ? undefined : findAll;
  const result = toLoadable(
    useQuery({ queryKey: [...searchKey(path), search ?? null], queryFn: load ?? skipToken, ...(isUsedOnce && { gcTime: 0 }) }),
  );

  if (!load) return { status: hasSearch ? "CHECK" : "PROMPT" };
  if (result.status !== "READY") return result;
  return result.data === null ? { status: "CHECK" } : { status: "READY", data: result.data };
}
