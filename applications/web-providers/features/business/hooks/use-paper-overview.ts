import { useQuery } from "@tanstack/react-query";
import { toLoadable } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

/** Papers of the cars and drivers, with a link to where they can change. */
export function usePaperOverview() {
  const cars = toLoadable(useQuery({ queryKey: ["partner", "cars"], queryFn: () => services.partnerCars.list() }));
  const drivers = toLoadable(useQuery({ queryKey: ["partner", "drivers"], queryFn: () => services.partnerDrivers.list() }));
  if (cars.status !== "READY") return cars;
  if (drivers.status !== "READY") return drivers;
  const toItem = (name: string, href: string, check: (typeof cars.data)[number]["check"]) => ({ href, name, state: check.state, waitingFor: check.progress?.waitingFor, papers: check.papers });
  return {
    status: "READY",
    groups: [
      { title: "Cars", items: cars.data.map((c) => toItem(`${c.name}, ${c.plate}`, `/vehicles/${c.id}`, c.check)) },
      { title: "Drivers", items: drivers.data.map((d) => toItem(d.name, `/drivers/${d.id}`, d.check)) },
    ].filter(({ items }) => items.length > 0),
  } as const;
}
export type PaperOverviewState = Extract<ReturnType<typeof usePaperOverview>, { status: "READY" }>;
