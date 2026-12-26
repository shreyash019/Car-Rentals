import type { CabQuote } from "@car-rentals/contracts";
import type { BookingGateway, CabGateway, TrackingGateway } from "../gateways";
import { isOpenCabState, toCheckoutStatus } from "../mappers/checkout";
import { formatTime } from "../mappers/date";
import type { Fact } from "../mappers/facts";
import { toPriceView, type PriceView } from "../mappers/price";
import { VEHICLE_TYPE_LABELS } from "../mappers/state";
import { toCarView, toTripMap, toTripView, type LiveCarView, type TripView } from "../mappers/trip";

export type CabQuoteView = {
  id: string;
  title: string;
  facts: Fact[];
  /** e.g. "6 min away". */
  eta: string;
  /** e.g. "10:42 am". */
  validUntil: string;
  price: PriceView;
  map: ReturnType<typeof toTripMap>;
};

export type CurrentTripView = { bookingId: string; needsPayment: boolean };

function toCabQuoteView({ id, vehicleType, request, distanceKm, etaMinutes, expiresAt, price }: CabQuote): CabQuoteView {
  return {
    id,
    title: VEHICLE_TYPE_LABELS[vehicleType],
    facts: [
      { label: "From", value: request.pickup.label },
      { label: "To", value: request.drop.label },
      { label: "Distance", value: `${distanceKm} km` },
    ],
    eta: `${etaMinutes} min away`,
    validUntil: formatTime(expiresAt),
    price: toPriceView(price),
    map: toTripMap(request.pickup, request.drop),
  };
}

export function createCabService(cab: CabGateway, bookings: BookingGateway, tracking: TrackingGateway) {
  return {
    async getQuote(quoteId: string): Promise<CabQuoteView> {
      return toCabQuoteView(await cab.getQuote(quoteId));
    },
    /** One price can be booked once, so the key comes from it. Confirming twice gives the same booking. */
    async book(quoteId: string): Promise<{ bookingId: string }> {
      const { id } = await cab.createBooking({ quoteId }, `book-${quoteId}`);
      return { bookingId: id };
    },
    async getTrip(bookingId: string): Promise<TripView | null> {
      return toTripView(await bookings.getBooking(bookingId));
    },
    /** null when no car is on its way. */
    async getCar(bookingId: string): Promise<LiveCarView | null> {
      const location = await tracking.getLocation(bookingId);
      return location && toCarView(location);
    },
    /** The newest trip the customer still has to follow or pay for. */
    async getCurrentTrip(): Promise<CurrentTripView | null> {
      const trips = await bookings.listBookings({ mode: "CAB" });
      const latest = trips.find((b) => isOpenCabState(b.state) || b.state === "COMPLETED");
      if (latest?.state === "COMPLETED") {
        const status = toCheckoutStatus(await bookings.getBooking(latest.id));
        if (status === "READY" || status === "FAILED") return { bookingId: latest.id, needsPayment: true };
      }
      const open = trips.find((b) => isOpenCabState(b.state));
      return open ? { bookingId: open.id, needsPayment: false } : null;
    },
  };
}
export type CabService = ReturnType<typeof createCabService>;
