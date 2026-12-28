import type { FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import type { DeskRow, DeskSection } from "@car-rentals/core";
import { toLoadable, toSearchHref } from "@car-rentals/web-kit";
import { readSearch } from "@/features/list";
import { DESK_PATH } from "@/lib/links";
import { services } from "@/lib/services";

/** Cars become late and customers cancel while the page is open. */
const REFRESH_MS = 60_000;

const toPageHref = ({ id, page }: DeskRow) => `${DESK_PATH}/${id}/${page === "RETURN" ? "return" : "handover"}`;

const withHrefs = (sections: DeskSection[]) => sections.map((section) => ({ ...section, rows: section.rows.map((row) => ({ ...row, href: toPageHref(row) })) }));

/** The work of the day. The search is in the link. */
export function useDeskList() {
  const router = useRouter();
  const q = (useSearchParams().get("q") ?? "").trim();
  const list = toLoadable(useQuery({ queryKey: ["centre-desk", "list", q], queryFn: () => services.centreDesk.list(q), refetchInterval: REFRESH_MS }));
  return {
    search: {
      q,
      onSearch: (event: FormEvent<HTMLFormElement>) => router.replace(toSearchHref(DESK_PATH, { q: readSearch(event) }), { scroll: false }),
    },
    list:
      list.status === "READY"
        ? { ...list, data: { needsYou: withHrefs(list.data.filter((s) => s.needsYou)), later: withHrefs(list.data.filter((s) => !s.needsYou)) } }
        : list,
    clearHref: DESK_PATH,
  };
}
type Ready = Extract<ReturnType<typeof useDeskList>["list"], { status: "READY" }>;
export type DeskSections = Ready["data"];
