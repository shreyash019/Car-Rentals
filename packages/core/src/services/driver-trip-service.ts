import type { FinishForm, StartCodeForm } from "../forms/driver";
import type { DriverTripGateway, TrackingGateway } from "../gateways";
import {
  toDriverHomeView,
  toDriverTripDetailsView,
  toDriverTripView,
  toOwnCarView,
  type DriverHomeView,
  type DriverTripDetailsView,
  type DriverTripView,
} from "../mappers/driver-trip";
import { toDriverEarningsView, type DriverEarningsView } from "../mappers/earnings";
import type { LiveCarView } from "../mappers/trip";

/** Requests, trips and money of the current driver. */
export function createDriverTripService(gateway: DriverTripGateway, tracking: TrackingGateway, now: () => Date) {
  return {
    async getHome(): Promise<DriverHomeView> {
      return toDriverHomeView(await gateway.getHome());
    },
    async accept(bookingId: string): Promise<void> {
      await gateway.answerRequest(bookingId, { accept: true });
    },
    async refuse(bookingId: string): Promise<void> {
      await gateway.answerRequest(bookingId, { accept: false });
    },
    async list(): Promise<DriverTripView[]> {
      return (await gateway.listTrips()).map(toDriverTripView);
    },
    async get(bookingId: string): Promise<DriverTripDetailsView> {
      return toDriverTripDetailsView(await gateway.getTrip(bookingId), now());
    },
    /** null when no car is on its way. */
    async getCar(bookingId: string): Promise<LiveCarView | null> {
      const location = await tracking.getLocation(bookingId);
      return location && toOwnCarView(location);
    },
    async arrive(bookingId: string): Promise<DriverTripDetailsView> {
      return toDriverTripDetailsView(await gateway.arrive(bookingId), now());
    },
    async start(bookingId: string, { code }: StartCodeForm): Promise<DriverTripDetailsView> {
      return toDriverTripDetailsView(await gateway.start(bookingId, { startCode: code }), now());
    },
    /** `form` is needed for an hourly trip only. */
    async finish(bookingId: string, form?: FinishForm): Promise<DriverTripDetailsView> {
      return toDriverTripDetailsView(await gateway.finish(bookingId, { usedKm: form && Number(form.km) }), now());
    },
    /** A driver gives a trip away once, so the key comes from both. */
    async cancel({ id, driverId }: Pick<DriverTripDetailsView, "id" | "driverId">): Promise<void> {
      await gateway.cancel(id, `driver-cancel-${id}-${driverId}`);
    },
    async getEarnings(): Promise<DriverEarningsView> {
      return toDriverEarningsView(await gateway.getEarnings());
    },
  };
}
export type DriverTripService = ReturnType<typeof createDriverTripService>;
