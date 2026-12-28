import type { Gateways } from "../gateways";
import { createAdminBookingService } from "./admin-booking-service";
import { createAdminOverviewService } from "./admin-overview-service";
import { createAdminPeopleService } from "./admin-people-service";
import { createAdminSettingsService } from "./admin-settings-service";
import { createBookingService } from "./booking-service";
import { createCabService } from "./cab-service";
import { createCentreDeskService } from "./centre-desk-service";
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
import { createAdminSupportService, createSupportService } from "./support-service";
import { createTripService } from "./trip-service";

/** Each feature step adds its own service here. */
export function createServices(gateways: Gateways, now: () => Date = () => new Date()) {
  const adminPeople = createAdminPeopleService(gateways.adminPeople, gateways.adminChecks);
  const adminBookings = createAdminBookingService(gateways.adminBookings, gateways.fleet);
  const adminSupport = createAdminSupportService(gateways.adminSupport);
  return {
    adminBookings,
    adminOverview: createAdminOverviewService({ people: adminPeople, bookings: adminBookings, support: adminSupport }, gateways.adminAudit),
    adminPeople,
    adminSettings: createAdminSettingsService(gateways.adminSettings, gateways.info, gateways.fleet, now),
    adminSupport,
    bookings: createBookingService(gateways.bookings, gateways.payments, gateways.fleet),
    cab: createCabService(gateways.cab),
    centreDesk: createCentreDeskService(gateways.centreDesk, now),
    centres: createCentreService(gateways.fleet),
    driver: createDriverService(gateways.driver),
    driverTrips: createDriverTripService(gateways.driverTrips, gateways.tracking, now),
    hourly: createHourlyService(gateways.hourly),
    info: createInfoService(gateways.info, gateways.fleet),
    licence: createLicenceService(gateways.documents),
    notifications: createNotificationService(gateways.notifications),
    partner: createPartnerService(gateways.partner),
    partnerCars: createPartnerCarService(gateways.partnerVehicles, gateways.fleet, now),
    partnerDrivers: createPartnerDriverService(gateways.partnerDrivers),
    partnerWork: createPartnerWorkService(gateways, now),
    payments: createPaymentService(gateways.bookings, gateways.payments, gateways.fleet),
    search: createSearchService(gateways, now),
    selfDrive: createSelfDriveService(gateways.fleet, gateways.selfDrive, now),
    session: createSessionService(gateways.session),
    support: createSupportService(gateways.support, now),
    trips: createTripService(gateways.bookings, gateways.tracking, gateways.cab, now),
  };
}
export type Services = ReturnType<typeof createServices>;
