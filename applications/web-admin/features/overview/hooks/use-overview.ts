import { useQuery } from "@tanstack/react-query";
import { toLoadable } from "@car-rentals/web-kit";
import { toHref } from "@/lib/links";
import { services } from "@/lib/services";

export function useOverview() {
  const overview = toLoadable(useQuery({ queryKey: ["admin", "overview"], queryFn: () => services.adminOverview.getOverview() }));
  if (overview.status !== "READY") return overview;
  const { checks, problems, late, running, history } = overview.data;
  return {
    status: "READY",
    numbers: [
      { label: "Checks waiting", value: checks.count },
      { label: "Problems without an answer", value: problems.count },
      { label: "Cars that are late", value: late.count },
      { label: "Bookings running now", value: running },
    ],
    // What everything has in common, so one list can show it.
    todo: [
      {
        id: "late",
        title: "Cars that are late",
        allHref: "/bookings?tab=active",
        count: late.count,
        items: late.first.map((b) => ({ id: b.id, href: toHref({ type: "BOOKING", id: b.id }), title: b.customer, note: `${b.modeLabel}, ${b.when}` })),
      },
      {
        id: "problems",
        title: "Problems without an answer",
        allHref: "/support?show=OPEN",
        count: problems.count,
        items: problems.first.map((p) => ({ id: p.id, href: toHref({ type: "PROBLEM", id: p.id }), title: p.customer.name, note: p.problem })),
      },
      {
        id: "checks",
        title: "Checks waiting",
        allHref: "/partners/verify",
        count: checks.count,
        items: checks.first.map((c) => ({ id: c.id, href: `/partners/verify/${c.id}`, title: c.name, note: `${c.typeLabel}, sent on ${c.sent}` })),
      },
    ].filter((part) => part.count > 0),
    history: history.map((entry) => ({ id: entry.id, href: toHref(entry.about), title: `${entry.action}: ${entry.subject}`, note: `${entry.admin}, ${entry.time}` })),
  } as const;
}
export type OverviewState = Extract<ReturnType<typeof useOverview>, { status: "READY" }>;
