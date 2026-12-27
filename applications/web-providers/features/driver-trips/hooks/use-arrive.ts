import { toUserError } from "@car-rentals/core";
import { useTripChange } from "./use-trip-change";

export function useArrive(tripId: string) {
  const arrive = useTripChange<void>(tripId, (trips) => trips.arrive(tripId));
  return { isBusy: arrive.isPending, formError: arrive.error && toUserError(arrive.error).message, onArrive: () => arrive.mutate() };
}
