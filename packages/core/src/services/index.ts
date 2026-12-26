import type { Gateways } from "../gateways";
import { createBookingService } from "./booking-service";

/** Each feature step adds its own service here. */
export function createServices(gateways: Gateways) {
  return { bookings: createBookingService(gateways.bookings) };
}
export type Services = ReturnType<typeof createServices>;
