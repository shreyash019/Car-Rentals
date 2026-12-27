import type { BookingGateway, TrackingGateway } from "../gateways";
import { isOpenCabState, toCheckoutStatus } from "../mappers/checkout";
import { canFollow, toLiveCarView, toTripView, type LiveCarView, type TripView } from "../mappers/trip";

export type CurrentTripView = { bookingId: string; needsPayment: boolean };

/** Trips with a driver: cab and hourly. */
export function createTripService(bookings: BookingGateway, tracking: TrackingGateway) {
  async function isUnpaid(bookingId: string) {
    const status = toCheckoutStatus(await bookings.getBooking(bookingId));
    return status === "READY" || status === "FAILED";
  }

  return {
    /** null when the customer drives. */
    async get(bookingId: string): Promise<TripView | null> {
      return toTripView(await bookings.getBooking(bookingId));
    },
    /** null when no car is on its way. */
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
