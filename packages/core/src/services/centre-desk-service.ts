import type { ReasonForm } from "../forms/admin";
import type { CarRecordForm, InspectionForm } from "../forms/centre-desk";
import type { CentreDeskGateway } from "../gateways";
import {
  toDeskBookingView,
  toDeskSections,
  toHandOver,
  toInspectCar,
  toInspectionPreview,
  toTakeBack,
  type DeskBookingView,
  type DeskSection,
  type InspectionPreview,
} from "../mappers/centre-desk";

export function createCentreDeskService(gateway: CentreDeskGateway, now: () => Date) {
  const toView = (details: Awaited<ReturnType<CentreDeskGateway["getBooking"]>>) => toDeskBookingView(details, now());
  return {
    /** What to do at the centre, or everything that matches the search. */
    list: async (q: string): Promise<DeskSection[]> => toDeskSections(await gateway.listBookings(), q, now()),
    get: async (bookingId: string): Promise<DeskBookingView> => toView(await gateway.getBooking(bookingId)),
    markReady: async (bookingId: string): Promise<DeskBookingView> => toView(await gateway.markReady(bookingId)),
    handOver: async (bookingId: string, form: CarRecordForm): Promise<DeskBookingView> => toView(await gateway.handOver(bookingId, toHandOver(form))),
    // A booking is refused or inspected once, so the keys come from the booking.
    refuse: async (bookingId: string, { reason }: ReasonForm): Promise<DeskBookingView> => toView(await gateway.refuse(bookingId, { reason }, `refuse-${bookingId}`)),
    takeBack: async (bookingId: string, form: CarRecordForm): Promise<DeskBookingView> => toView(await gateway.takeBack(bookingId, toTakeBack(form))),
    async preview(bookingId: string, form: InspectionForm): Promise<InspectionPreview> {
      const input = toInspectCar(form);
      return toInspectionPreview(await gateway.previewInspection(bookingId, input), input);
    },
    inspect: async (bookingId: string, form: InspectionForm): Promise<DeskBookingView> =>
      toView(await gateway.inspect(bookingId, toInspectCar(form), `inspect-${bookingId}`)),
  };
}
export type CentreDeskService = ReturnType<typeof createCentreDeskService>;
