import type { Gateways } from "@car-rentals/core";
import { createBackend, type Backend, type MockOptions } from "./backend";
import { createDemoControls, type DemoControls } from "./demo";
import { createInfoGateway, createNotificationGateway } from "./gateways/account";
import {
  createAdminAuditGateway,
  createAdminBookingGateway,
  createAdminCheckGateway,
  createAdminPeopleGateway,
  createAdminSettingsGateway,
} from "./gateways/admin";
import { createCentreDeskGateway } from "./gateways/centre-desk";
import { createDocumentGateway } from "./gateways/documents";
import { createDriverGateway, createDriverTripGateway } from "./gateways/driver";
import { createPartnerDriverGateway, createPartnerGateway, createPartnerVehicleGateway, createPartnerWorkGateway } from "./gateways/partner";
import { createCabGateway, createHourlyGateway, createSelfDriveGateway } from "./gateways/quoting";
import { createBookingGateway, createFleetGateway, createPaymentGateway, createPlaceGateway } from "./gateways/records";
import { createSessionGateway } from "./gateways/session";
import { createAdminSupportGateway, createSupportGateway } from "./gateways/support";
import { createTrackingGateway } from "./gateways/tracking";

export type { MockOptions } from "./backend";
export type { DemoControls, DemoSnapshot, TripDemo } from "./demo";
export type { DemoSettings } from "./database";
export { createMemoryStore } from "./database";
export { SAMPLE_LOGIN } from "./gateways/session";
export { SAMPLE_ACCOUNTS } from "./sample-accounts";

function createGateways(backend: Backend): Gateways {
  return {
    session: createSessionGateway(backend),
    places: createPlaceGateway(backend),
    fleet: createFleetGateway(backend),
    documents: createDocumentGateway(backend),
    cab: createCabGateway(backend),
    hourly: createHourlyGateway(backend),
    selfDrive: createSelfDriveGateway(backend),
    bookings: createBookingGateway(backend),
    tracking: createTrackingGateway(backend),
    payments: createPaymentGateway(backend),
    notifications: createNotificationGateway(backend),
    info: createInfoGateway(backend),
    partner: createPartnerGateway(backend),
    partnerVehicles: createPartnerVehicleGateway(backend),
    partnerDrivers: createPartnerDriverGateway(backend),
    partnerWork: createPartnerWorkGateway(backend),
    driver: createDriverGateway(backend),
    driverTrips: createDriverTripGateway(backend),
    support: createSupportGateway(backend),
    adminChecks: createAdminCheckGateway(backend),
    adminPeople: createAdminPeopleGateway(backend),
    adminBookings: createAdminBookingGateway(backend),
    adminSettings: createAdminSettingsGateway(backend),
    adminSupport: createAdminSupportGateway(backend),
    adminAudit: createAdminAuditGateway(backend),
    centreDesk: createCentreDeskGateway(backend),
  };
}

export function createMockBackend(options?: MockOptions): { gateways: Gateways; demo: DemoControls } {
  const backend = createBackend(options);
  return { gateways: createGateways(backend), demo: createDemoControls(backend) };
}

/** Shared by the gateways and the demo panel, so both use the same data. */
const shared = createMockBackend();
export const mockGateways: Gateways = shared.gateways;
export const demoControls: DemoControls = shared.demo;
