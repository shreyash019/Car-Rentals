import type { TripRoute } from "@car-rentals/contracts";
import { toUserError, type UserError } from "../error";
import type { BookingGateway, CabGateway, TrackingGateway } from "../gateways";
import { toCarPositionView, toLastSeen, type CarPositionView } from "../mappers/car-position";
import { isOpenCabState, toCheckoutStatus } from "../mappers/checkout";
import { loadRouteMap } from "../mappers/route";
import { canFollow, toLiveCarView, toTripView, type LiveCarView, type TripView } from "../mappers/trip";

export type CurrentTripView = { bookingId: string; needsPayment: boolean };

/** Trips with a driver: cab and hourly. */
export function createTripService(bookings: BookingGateway, tracking: TrackingGateway, cab: Pick<CabGateway, "getRoute">, now: () => Date) {
  async function isUnpaid(bookingId: string) {
    const status = toCheckoutStatus(await bookings.getBooking(bookingId));
    return status === "READY" || status === "FAILED";
  }

  return {
    /** null when the customer drives. */
    async get(bookingId: string): Promise<TripView | null> {
      return toTripView(await bookings.getBooking(bookingId));
    },
    /** The way from pickup to drop. null when there is no drop. */
    async getRoute(bookingId: string): Promise<{ route: TripRoute["points"]; isApproximate: boolean } | null> {
      const { booking } = await bookings.getBooking(bookingId);
      if (booking.mode !== "CAB") return null;
      const { route, isApproximate } = await loadRouteMap(cab, { pickup: booking.pickup, drop: booking.drop });
      return { route, isApproximate };
    },
    /** Follows the car until the returned function is called. The same position may come more than once. */
    follow(bookingId: string, onUpdate: (position: CarPositionView) => void, onError: (error: UserError) => void): () => void {
      return tracking.subscribe(
        bookingId,
        (position) => onUpdate(toCarPositionView(position)),
        (error) => onError(toUserError(error)),
      );
    },
    /** Missing while the position is fresh. */
    getLastSeen: ({ recordedAt }: Pick<CarPositionView, "recordedAt">): string | undefined => toLastSeen(recordedAt, now()),
    /** The car and the way it is taking now. null when no car is on its way. */
    async getCar(bookingId: string): Promise<LiveCarView | null> {
      const location = await tracking.getLocation(bookingId);
      return location && toLiveCarView(location);
    },
    /** What the customer should do first: pay for a trip, or what is left of one, or else follow the newest one. */
    async getCurrent(): Promise<CurrentTripView | null> {
      const trips = await bookings.listBookings({});
      const unpaidHourly = trips.find((b) => b.mode === "HOURLY" && b.state === "PENDING_PAYMENT");
      const lastCab = trips.find((b) => b.mode === "CAB" && (isOpenCabState(b.state) || b.state === "COMPLETED"));
      const finishedCab = lastCab?.state === "COMPLETED" ? lastCab : undefined;
      const withDifference = trips.filter((b) => b.mode === "HOURLY" && (b.finalBill?.differencePaise ?? 0) > 0);
      for (const booking of [unpaidHourly, finishedCab, ...withDifference]) {
        if (booking && (await isUnpaid(booking.id))) return { bookingId: booking.id, needsPayment: true };
      }
      const open = trips.find(canFollow);
      return open ? { bookingId: open.id, needsPayment: false } : null;
    },
  };
}
export type TripService = ReturnType<typeof createTripService>;
