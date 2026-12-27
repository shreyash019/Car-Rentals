import type { CheckSubject, PartnerBooking } from "@car-rentals/contracts";
import type { Gateways } from "../gateways";
import { toCheckView } from "../mappers/check";
import { formatDateTime, utcToLocal } from "../mappers/date";
import { toEarningsView, type EarningsView, type PayoutView } from "../mappers/earnings";
import {
  toPartnerBookingDetailsView,
  toPartnerBookingView,
  type PartnerBookingDetailsView,
  type PartnerBookingView,
} from "../mappers/partner-booking";

/** Something the partner should do or know. */
export type PartnerAlert = {
  id: string;
  tone: "info" | "warning" | "danger";
  title: string;
  message: string;
  /** Where it can be solved. */
  about: { type: CheckSubject["type"] | "BOOKING"; id: string } | { type: "NEW_CAR" | "NEW_DRIVER" };
};

export type PartnerDashboardView = {
  alerts: PartnerAlert[];
  /** Everything that runs today in the city, next one first. */
  today: PartnerBookingView[];
  cars: { listed: number; all: number };
  drivers: { online: number; all: number };
  nextPayout?: PayoutView;
};

type WorkGateways = Pick<Gateways, "fleet" | "partner" | "partnerVehicles" | "partnerDrivers" | "partnerWork">;

function toLateAlert({ id, state, range, vehicle, customerName }: PartnerBooking): PartnerAlert[] {
  if (state !== "OVERDUE") return [];
  const message = `${customerName} should have returned it by ${formatDateTime(range.end)}. The charge for a late return goes to you.`;
  return [{ id, tone: "danger", title: `${vehicle.name} is late`, message, about: { type: "BOOKING", id } }];
}

export function createPartnerWorkService({ fleet, partner, partnerVehicles, partnerDrivers, partnerWork }: WorkGateways, now: () => Date) {
  return {
    async listBookings(): Promise<PartnerBookingView[]> {
      const [bookings, centres] = await Promise.all([partnerWork.listBookings(), fleet.listCentres()]);
      return bookings.map((b) => toPartnerBookingView(b, centres));
    },
    async getBooking(bookingId: string): Promise<PartnerBookingDetailsView> {
      const [details, centres] = await Promise.all([partnerWork.getBooking(bookingId), fleet.listCentres()]);
      return toPartnerBookingDetailsView(details, centres);
    },
    async getEarnings(): Promise<EarningsView> {
      return toEarningsView(await partnerWork.getEarnings());
    },
    async getDashboard(): Promise<PartnerDashboardView> {
      const [account, cars, drivers, bookings, earnings, centres] = await Promise.all([
        partner.getAccount(),
        partnerVehicles.listVehicles(),
        partnerDrivers.listDrivers(),
        partnerWork.listBookings(),
        partnerWork.getEarnings(),
        fleet.listCentres(),
      ]);

      const checks = [
        { name: account.partner.name, view: toCheckView({ type: "PARTNER", id: account.partner.id }, account.partner, account.documents) },
        ...cars.map(({ vehicle, documents }) => ({ name: vehicle.name, view: toCheckView({ type: "VEHICLE", id: vehicle.id }, vehicle, documents) })),
        ...drivers.map(({ driver, documents }) => ({ name: driver.name, view: toCheckView({ type: "DRIVER", id: driver.id }, driver, documents) })),
      ];
      const checkAlerts = checks.flatMap(({ name, view }): PartnerAlert[] => {
        const { subject, title, message, canEdit, isBeingChecked, isBlocked, state } = view;
        // The partner can do nothing while a car or a driver is checked. Only the check of the business is news.
        if (!canEdit && !isBlocked && !(subject.type === "PARTNER" && isBeingChecked)) return [];
        const tone = isBeingChecked && !isBlocked ? "info" : state.tone === "danger" ? "danger" : "warning";
        return [{ id: subject.id, tone, title: `${name}: ${title}`, message, about: subject }];
      });
      const missing: PartnerAlert[] = [
        ...(cars.length === 0
          ? [{ id: "no-car", tone: "info" as const, title: "Add your first car", message: "Customers can book it as soon as we have checked it.", about: { type: "NEW_CAR" as const } }]
          : []),
        ...(drivers.length === 0
          ? [{ id: "no-driver", tone: "info" as const, title: "Add your first driver", message: "Without a driver, your cars can only be booked for self-drive.", about: { type: "NEW_DRIVER" as const } }]
          : []),
      ];

      const day = utcToLocal(now().toISOString()).slice(0, 10);
      const runsToday = ({ range }: PartnerBooking) => utcToLocal(range.start).slice(0, 10) <= day && utcToLocal(range.end).slice(0, 10) >= day;
      const canBeBooked = account.partner.state === "APPROVED" && !account.partner.blockedReason;
      return {
        alerts: [...bookings.flatMap(toLateAlert), ...checkAlerts, ...missing],
        today: bookings
          .filter((b) => runsToday(b) || b.state === "OVERDUE")
          .map((b) => toPartnerBookingView(b, centres))
          .filter((b) => b.tab !== "past")
          .sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
        cars: { listed: canBeBooked ? cars.filter(({ vehicle }) => vehicle.state === "APPROVED").length : 0, all: cars.length },
        drivers: { online: drivers.filter(({ driver }) => driver.isOnline).length, all: drivers.length },
        nextPayout: toEarningsView(earnings).next,
      };
    },
  };
}
export type PartnerWorkService = ReturnType<typeof createPartnerWorkService>;
