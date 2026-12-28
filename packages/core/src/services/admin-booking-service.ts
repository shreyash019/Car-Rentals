import type { ReasonForm } from "../forms/admin";
import type { AdminBookingGateway, FleetGateway } from "../gateways";
import { toPlatformEarningsView, type PlatformEarningsView } from "../mappers/money-summary";
import {
  toAdminBookingDetailsView,
  toAdminBookingRow,
  toAdminDepositRow,
  toAdminPaymentRow,
  type AdminBookingDetailsView,
  type AdminBookingRow,
  type AdminMoneyRow,
} from "../mappers/admin-booking";

export function createAdminBookingService(gateway: AdminBookingGateway, fleet: FleetGateway) {
  return {
    async list(): Promise<AdminBookingRow[]> {
      const [bookings, centres] = await Promise.all([gateway.listBookings(), fleet.listCentres()]);
      return bookings.map((b) => toAdminBookingRow(b, centres));
    },
    get: async (bookingId: string): Promise<AdminBookingDetailsView> => toAdminBookingDetailsView(await gateway.getBooking(bookingId)),
    /** A booking is cancelled once, so the key comes from the booking. */
    cancel: async (bookingId: string, { reason }: ReasonForm): Promise<AdminBookingDetailsView> =>
      toAdminBookingDetailsView(await gateway.cancelBooking(bookingId, { reason }, `admin-cancel-${bookingId}`)),
    listPayments: async (): Promise<AdminMoneyRow[]> => (await gateway.listPayments()).map(toAdminPaymentRow),
    listDeposits: async (): Promise<AdminMoneyRow[]> => (await gateway.listDeposits()).map(toAdminDepositRow),
    getEarnings: async (): Promise<PlatformEarningsView> => toPlatformEarningsView(await gateway.getEarnings()),
  };
}
export type AdminBookingService = ReturnType<typeof createAdminBookingService>;
