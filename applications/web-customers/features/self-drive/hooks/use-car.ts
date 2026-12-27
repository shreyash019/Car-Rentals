import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { isLocalTime } from "@car-rentals/core";
import { parseDate } from "@car-rentals/ui";
import { toSearchHref, toLoadable } from "@car-rentals/web-kit";
import { SELF_DRIVE_MODE, readForm } from "@/features/search";
import { services } from "@/lib/services";

const toDay = (time: string) => parseDate(time.slice(0, 10));

export const carKey = (vehicleId: string) => ["car", vehicleId];

/** One car, with its calendar. The dates in the link are marked there. */
export function useCar(vehicleId: string) {
  const { start, end } = readForm(useSearchParams(), SELF_DRIVE_MODE.empty);
  const car = toLoadable(useQuery({ queryKey: carKey(vehicleId), queryFn: () => services.selfDrive.getCar(vehicleId) }));
  if (car.status !== "READY") return car;
  const isChosen = isLocalTime(start) && isLocalTime(end) && start < end;
  return {
    status: "READY",
    car: car.data,
    carsHref: toSearchHref(SELF_DRIVE_MODE.path, { start, end }),
    calendar: {
      blockedRanges: car.data.taken.map((days) => ({ start: parseDate(days.start), end: parseDate(days.end) })),
      minValue: parseDate(car.data.today),
      value: isChosen ? { start: toDay(start), end: toDay(end) } : null,
    },
  } as const;
}
export type CarState = Extract<ReturnType<typeof useCar>, { status: "READY" }>;
