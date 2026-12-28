import { useQuery } from "@tanstack/react-query";
import type { PartnerTodo } from "@car-rentals/core";
import { toLoadable } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

function toLink(about: PartnerTodo["about"]): { href: string; label: string } {
  switch (about.type) {
    case "BOOKING":
      return { href: `/bookings/${about.id}`, label: "Open booking" };
    case "VEHICLE":
      return { href: `/vehicles/${about.id}`, label: "Open car" };
    case "DRIVER":
      return { href: `/drivers/${about.id}`, label: "Open driver" };
    case "PARTNER":
      return { href: "/documents", label: "Open papers" };
    case "NEW_CAR":
      return { href: "/vehicles/new", label: "Add a car" };
    case "NEW_DRIVER":
      return { href: "/drivers/new", label: "Add a driver" };
  }
}

export function useDashboard() {
  const dashboard = toLoadable(useQuery({ queryKey: ["partner", "dashboard"], queryFn: () => services.partnerWork.getDashboard() }));
  if (dashboard.status !== "READY") return dashboard;
  const { needsYou, waiting, ...data } = dashboard.data;
  return {
    status: "READY",
    ...data,
    needsYou: needsYou.map(({ about, ...todo }) => ({ ...todo, link: toLink(about) })),
    waiting: waiting.map(({ about, ...check }) => ({ ...check, href: toLink(about).href })),
  } as const;
}
export type DashboardState = Extract<ReturnType<typeof useDashboard>, { status: "READY" }>;
