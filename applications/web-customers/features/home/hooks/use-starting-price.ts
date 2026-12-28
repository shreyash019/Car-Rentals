import { useQuery } from "@tanstack/react-query";
import { toStartingPrices, type StartingPrices } from "@car-rentals/core";
import { toLoadable } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

export type ServiceMode = keyof StartingPrices;
/** Shown one after the other: "₹50 to start + ₹12 per km". */
export type PricePart = { amount: number; unit: string };

const TO_PARTS: Record<ServiceMode, (prices: StartingPrices) => PricePart[]> = {
  cab: ({ cab }) => (cab ? [{ amount: cab.base, unit: "to start" }, { amount: cab.perKm, unit: "per km" }] : []),
  hourly: ({ hourly }) => (hourly ? [{ amount: hourly.perHour, unit: "per hour" }, { amount: hourly.perKm, unit: "per km" }] : []),
  selfDrive: ({ selfDrive }) => (selfDrive ? [{ amount: selfDrive.perDay, unit: "per day" }] : []),
};

/** The three prices share one request, and the Prices page uses it too. */
export function useStartingPrice(mode: ServiceMode) {
  return toLoadable(
    useQuery({
      queryKey: ["pricing"],
      queryFn: () => services.info.getPricing(),
      select: (pricing) => TO_PARTS[mode](toStartingPrices(pricing)),
    }),
  );
}
