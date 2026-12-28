import type { CabQuote, VehicleType } from "@car-rentals/contracts";
import type { CabGateway } from "../gateways";
import { formatTime } from "../mappers/date";
import type { Fact } from "../mappers/facts";
import { toPriceView, type PriceView } from "../mappers/price";
import { VEHICLE_TYPE_LABELS } from "../mappers/state";
import { loadRouteMap, type RouteMapView } from "../mappers/route";

export type CabQuoteView = {
  id: string;
  type: VehicleType;
  title: string;
  facts: Fact[];
  /** e.g. "6 min away". */
  eta: string;
  /** e.g. "10:42 am". */
  validUntil: string;
  price: PriceView;
  map: RouteMapView;
};

function toCabQuoteView({ id, vehicleType, request, distanceKm, etaMinutes, expiresAt, price }: CabQuote, map: RouteMapView): CabQuoteView {
  return {
    id,
    type: vehicleType,
    title: VEHICLE_TYPE_LABELS[vehicleType],
    facts: [
      { label: "From", value: request.pickup.label },
      { label: "To", value: request.drop.label },
      { label: "Distance", value: `${distanceKm} km` },
    ],
    eta: `${etaMinutes} min away`,
    validUntil: formatTime(expiresAt),
    price: toPriceView(price),
    map,
  };
}

export function createCabService(cab: CabGateway) {
  return {
    async getQuote(quoteId: string): Promise<CabQuoteView> {
      const quote = await cab.getQuote(quoteId);
      return toCabQuoteView(quote, await loadRouteMap(cab, quote.request));
    },
    /** One price can be booked once, so the key comes from it. Confirming twice gives the same booking. */
    async book(quoteId: string): Promise<{ bookingId: string }> {
      const { id } = await cab.createBooking({ quoteId }, `book-${quoteId}`);
      return { bookingId: id };
    },
  };
}
export type CabService = ReturnType<typeof createCabService>;
