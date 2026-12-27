import type { CabQuote } from "@car-rentals/contracts";
import type { CabGateway } from "../gateways";
import { formatTime } from "../mappers/date";
import type { Fact } from "../mappers/facts";
import { toPriceView, type PriceView } from "../mappers/price";
import { VEHICLE_TYPE_LABELS } from "../mappers/state";
import { toTripMap } from "../mappers/trip";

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

export function createCabService(cab: CabGateway) {
  return {
    async getQuote(quoteId: string): Promise<CabQuoteView> {
      return toCabQuoteView(await cab.getQuote(quoteId));
    },
    /** One price can be booked once, so the key comes from it. Confirming twice gives the same booking. */
    async book(quoteId: string): Promise<{ bookingId: string }> {
      const { id } = await cab.createBooking({ quoteId }, `book-${quoteId}`);
      return { bookingId: id };
    },
  };
}
export type CabService = ReturnType<typeof createCabService>;
