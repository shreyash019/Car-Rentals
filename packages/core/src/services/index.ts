import type { Gateways } from "../gateways";
import { createBookingService } from "./booking-service";
import { createSearchService } from "./search-service";
import { createSessionService } from "./session-service";

/** Each feature step adds its own service here. */
export function createServices(gateways: Gateways, now: () => Date = () => new Date()) {
  return {
    bookings: createBookingService(gateways.bookings),
    search: createSearchService(gateways, now),
    session: createSessionService(gateways.session),
  };
}
export type Services = ReturnType<typeof createServices>;
