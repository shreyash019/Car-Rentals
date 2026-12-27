import { useQuery } from "@tanstack/react-query";
import type { TripView } from "@car-rentals/core";
import { toLoadable } from "@car-rentals/web-kit";
import { toSearchAgainHref } from "@/features/search";
import { services } from "@/lib/services";

const LIVE_MS = 3000;
/** For a trip that starts later, such as a paid hourly booking. */
const LATER_MS = 15_000;
const CAR_MS = 2000;

function toNextLink({ id, next, toPay, searchAgain }: TripView) {
  switch (next) {
    case "PAY":
      return { href: `/checkout/${id}`, label: `Pay ${toPay}` };
    case "SEE_PAYMENT":
      return { href: `/checkout/${id}/result`, label: "See the payment" };
    case "RECEIPT":
      return { href: `/bookings/${id}/receipt`, label: "Rate your driver and see the receipt" };
    case "SEARCH_AGAIN":
      return { href: toSearchAgainHref(searchAgain), label: "Search again" };
    default:
      return undefined;
  }
}

/** One trip and its car. Asks for news every few seconds while the trip is going on. */
export function useTrip(bookingId: string) {
  const query = useQuery({
    queryKey: ["trip", bookingId],
    queryFn: () => services.trips.get(bookingId),
    refetchInterval: ({ state: { data } }) => (data?.isOpen ? (data.isLive ? LIVE_MS : LATER_MS) : false),
  });
  const trip = toLoadable(query);
  const hasCar = query.data?.hasCar ?? false;
  const { data: car } = useQuery({
    // The state is part of the key, so a car never shows up on the previous part of the trip.
    queryKey: ["trip-car", bookingId, query.data?.state.label],
    queryFn: () => services.trips.getCar(bookingId),
    enabled: hasCar,
    // null: the driver is known, but hasn't left yet.
    refetchInterval: ({ state }) => (state.data === null ? LATER_MS : CAR_MS),
  });

  if (trip.status !== "READY") return trip;
  if (!trip.data) return { status: "NO_DRIVER", detailsHref: `/bookings/${bookingId}` } as const;
  const { markers, route } = trip.data;
  return {
    status: "READY",
    trip: trip.data,
    map: car ? { markers: [...markers, car.marker], route: car.route } : { markers, route },
    eta: car?.eta,
    nextLink: toNextLink(trip.data),
  } as const;
}
