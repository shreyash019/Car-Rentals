import { useQuery } from "@tanstack/react-query";
import { toSearchHref, toLoadable } from "@car-rentals/web-kit";
import { SELF_DRIVE_MODE, toCarPath } from "@/features/search";
import { services } from "@/lib/services";

export function useCentres() {
  return toLoadable(useQuery({ queryKey: ["centres"], queryFn: () => services.centres.list() }));
}

/** One centre, with links to its cars. */
export function useCentre(centreId: string) {
  const centre = toLoadable(useQuery({ queryKey: ["centre", centreId], queryFn: () => services.centres.get(centreId) }));
  if (centre.status !== "READY") return centre;
  const { cars, ...details } = centre.data;
  return {
    status: "READY",
    centre: details,
    cars: cars.map((car) => ({ ...car, href: toCarPath(car.id) })),
    searchHref: toSearchHref(SELF_DRIVE_MODE.path, { centre: centreId }),
  } as const;
}
