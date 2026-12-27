import type { Gateways } from "../gateways";
import { createBookingService } from "./booking-service";
import { createCabService } from "./cab-service";
import { createHourlyService } from "./hourly-service";
import { createPaymentService } from "./payment-service";
import { createSearchService } from "./search-service";
import { createSessionService } from "./session-service";
import { createTripService } from "./trip-service";

/** Each feature step adds its own service here. */
export function createServices(gateways: Gateways, now: () => Date = () => new Date()) {
  return {
    bookings: createBookingService(gateways.bookings),
    cab: createCabService(gateways.cab),
    hourly: createHourlyService(gateways.hourly),
    payments: createPaymentService(gateways.bookings, gateways.payments),
    search: createSearchService(gateways, now),
    session: createSessionService(gateways.session),
    trips: createTripService(gateways.bookings, gateways.tracking),
  };
}
export type Services = ReturnType<typeof createServices>;
