import type { SetBlocked } from "@car-rentals/contracts";
import type { ReasonForm } from "../forms/admin";
import type { AdminCheckGateway, AdminPeopleGateway } from "../gateways";
import {
  toCheckRow,
  toCheckSubject,
  toCustomerRow,
  toCustomerSubject,
  toDriverRow,
  toPartnerRow,
  toPartnerSubject,
  toVehicleRow,
  toVehicleSubject,
  type AdminCheckRow,
  type AdminRow,
  type AdminSubjectView,
} from "../mappers/admin-people";

/** Partners, drivers, cars and customers: who they are, if they may start, and if they are blocked. */
export function createAdminPeopleService(people: AdminPeopleGateway, checks: AdminCheckGateway) {
  return {
    listPartners: async (): Promise<AdminRow[]> => (await people.listPartners()).map(toPartnerRow),
    listDrivers: async (): Promise<AdminRow[]> => (await people.listDrivers()).map(toDriverRow),
    listCars: async (): Promise<AdminRow[]> => (await people.listVehicles()).map(toVehicleRow),
    listCustomers: async (): Promise<AdminRow[]> => (await people.listCustomers()).map(toCustomerRow),
    getPartner: async (id: string): Promise<AdminSubjectView> => toPartnerSubject(await people.getPartner(id)),
    getCar: async (id: string): Promise<AdminSubjectView> => toVehicleSubject(await people.getVehicle(id)),
    getCustomer: async (id: string): Promise<AdminSubjectView> => toCustomerSubject(await people.getCustomer(id)),
    /** The longest wait first. */
    listChecks: async (): Promise<AdminCheckRow[]> => (await checks.listChecks()).map(toCheckRow),
    getCheck: async (id: string): Promise<AdminSubjectView> => toCheckSubject(await checks.getCheck(id)),
    approve: async (id: string): Promise<AdminSubjectView> => toCheckSubject(await checks.decide(id, { isApproved: true })),
    reject: async (id: string, { reason }: ReasonForm): Promise<AdminSubjectView> => toCheckSubject(await checks.decide(id, { isApproved: false, reason })),
    block: (subject: SetBlocked["subject"], { reason }: ReasonForm): Promise<void> => people.setBlocked({ subject, reason }),
    unblock: (subject: SetBlocked["subject"]): Promise<void> => people.setBlocked({ subject, reason: null }),
  };
}
export type AdminPeopleService = ReturnType<typeof createAdminPeopleService>;
