import { useQuery } from "@tanstack/react-query";
import { toLoadable } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

/** The customer can cancel or add time. */
const NEWS_MS = 5_000;
const CAR_MS = 2_000;
const NOT_LEFT_YET_MS = 15_000;

/** One trip and where the car is. */
export function useDriverTrip(tripId: string) {
  const query = useQuery({
    queryKey: ["driver", "trips", tripId],
    queryFn: () => services.driverTrips.get(tripId),
    refetchInterval: ({ state }) => (state.data?.step ? NEWS_MS : false),
  });
  const trip = toLoadable(query);
  const { data: car } = useQuery({
    // The state is part of the key, so the car never shows up on the previous part of the trip.
    queryKey: ["driver", "car", tripId, query.data?.state.label],
    queryFn: () => services.driverTrips.getCar(tripId),
    enabled: query.data?.hasCar ?? false,
    refetchInterval: ({ state }) => (state.data === null ? NOT_LEFT_YET_MS : CAR_MS),
  });
  if (trip.status !== "READY") return trip;
  const { markers, route } = trip.data;
  return {
    status: "READY",
    trip: trip.data,
    map: car ? { markers: [...markers, car.marker], route: car.route } : { markers, route },
    eta: car?.eta,
  } as const;
}
export type DriverTripState = Extract<ReturnType<typeof useDriverTrip>, { status: "READY" }>;
