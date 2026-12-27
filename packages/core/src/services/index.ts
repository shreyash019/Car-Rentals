import type { Gateways } from "../gateways";
import { createBookingService } from "./booking-service";
import { createCabService } from "./cab-service";
import { createCentreService } from "./centre-service";
import { createDriverService } from "./driver-service";
import { createDriverTripService } from "./driver-trip-service";
import { createHourlyService } from "./hourly-service";
import { createInfoService } from "./info-service";
import { createLicenceService } from "./licence-service";
import { createNotificationService } from "./notification-service";
import { createPartnerCarService } from "./partner-car-service";
import { createPartnerDriverService } from "./partner-driver-service";
import { createPartnerService } from "./partner-service";
import { createPartnerWorkService } from "./partner-work-service";
import { createPaymentService } from "./payment-service";
import { createSearchService } from "./search-service";
import { createSelfDriveService } from "./self-drive-service";
import { createSessionService } from "./session-service";
import { createTripService } from "./trip-service";

/** Each feature step adds its own service here. */
export function createServices(gateways: Gateways, now: () => Date = () => new Date()) {
  return {
    bookings: createBookingService(gateways.bookings, gateways.payments, gateways.fleet),
    cab: createCabService(gateways.cab),
    centres: createCentreService(gateways.fleet),
    driver: createDriverService(gateways.driver),
    driverTrips: createDriverTripService(gateways.driverTrips, gateways.tracking),
    hourly: createHourlyService(gateways.hourly),
    info: createInfoService(gateways.info, gateways.fleet),
    licence: createLicenceService(gateways.documents),
    notifications: createNotificationService(gateways.notifications),
    partner: createPartnerService(gateways.partner),
    partnerCars: createPartnerCarService(gateways.partnerVehicles, gateways.fleet, now),
    partnerDrivers: createPartnerDriverService(gateways.partnerDrivers),
    partnerWork: createPartnerWorkService(gateways, now),
    payments: createPaymentService(gateways.bookings, gateways.payments),
    search: createSearchService(gateways, now),
    selfDrive: createSelfDriveService(gateways.fleet, gateways.selfDrive, now),
    session: createSessionService(gateways.session),
    trips: createTripService(gateways.bookings, gateways.tracking),
  };
}
export type Services = ReturnType<typeof createServices>;
