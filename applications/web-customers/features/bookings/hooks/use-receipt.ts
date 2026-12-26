import { useBooking } from "./use-booking";

export function useReceipt(bookingId: string) {
  return { booking: useBooking(bookingId), onPrint: () => window.print() };
}
