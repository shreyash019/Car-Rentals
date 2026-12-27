import { AUDIT_FILTERS } from "@car-rentals/core";
import { useAdminList } from "@/features/list";
import { toHref } from "@/lib/links";
import { services } from "@/lib/services";

export function useHistory() {
  const list = useAdminList({ queryKey: ["history"], load: () => services.adminOverview.listHistory(), path: "/audit", options: AUDIT_FILTERS });
  if (list.status !== "READY") return list;
  return { ...list, items: list.items.map((entry) => ({ ...entry, href: toHref(entry.about) })) };
}
export type HistoryEntry = Extract<ReturnType<typeof useHistory>, { status: "READY" }>["items"][number];
