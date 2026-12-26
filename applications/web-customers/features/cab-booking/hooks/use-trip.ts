import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toUserError, type TripView } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { CAB_MODE, toSearchHref } from "@/features/search";
import { toLoadable } from "@/lib/loadable";
import { services } from "@/lib/services";

const TRIP_EVERY_MS = 3000;
const CAR_EVERY_MS = 2000;

function toNextLink({ id, next, fare, places }: TripView) {
  switch (next) {
    case "PAY":
      return { href: `/checkout/${id}`, label: `Pay ${fare}` };
    case "RECEIPT":
      return { href: `/bookings/${id}/receipt`, label: "Rate your driver and see the receipt" };
    case "SEARCH_AGAIN":
      return { href: toSearchHref(CAB_MODE.path, { pickup: places.pickup ?? "", drop: places.drop ?? "" }), label: "Search again" };
    default:
      return undefined;
  }
}

/** One trip and its car. Asks for news every few seconds while the trip is going on. */
export function useTrip(bookingId: string) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: ["trip", bookingId],
    queryFn: () => services.cab.getTrip(bookingId),
    refetchInterval: ({ state }) => (state.data?.isOpen ? TRIP_EVERY_MS : false),
  });
  const trip = toLoadable(query);
  const hasCar = query.data?.hasCar ?? false;
  const { data: car } = useQuery({
    // The state is part of the key, so a car never shows up on the previous part of the trip.
    queryKey: ["trip-car", bookingId, query.data?.state.label],
    queryFn: () => services.cab.getCar(bookingId),
    enabled: hasCar,
    refetchInterval: CAR_EVERY_MS,
  });
  const cancel = useMutation({
    mutationFn: () => services.bookings.cancel(bookingId),
    onSuccess() {
      toast.success("Your trip was cancelled");
      return queryClient.invalidateQueries();
    },
    onError: (error) => toast.error("We couldn't cancel your trip", { description: toUserError(error).message }),
  });

  if (trip.status !== "READY") return trip;
  if (!trip.data) return { status: "NOT_A_CAB", detailsHref: `/bookings/${bookingId}` } as const;
  const { markers, route } = trip.data;
  return {
    status: "READY",
    trip: trip.data,
    map: car ? { markers: [...markers, car.marker], route: car.route } : { markers, route },
    eta: car?.eta,
    nextLink: toNextLink(trip.data),
    onCancel: async () => {
      await cancel.mutateAsync();
    },
  } as const;
}
