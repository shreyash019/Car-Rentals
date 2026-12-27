import type { HourlyGateway } from "../gateways";
import { formatDateTime } from "../mappers/date";
import { toExtensionView, type ExtensionView } from "../mappers/extend";

export function createHourlyService(hourly: HourlyGateway) {
  return {
    /**
     * Keeps a car for a few minutes, so the customer can pay. One price can be booked once, so the key comes
     * from it. Choosing twice gives the same booking.
     */
    async book(quoteId: string): Promise<{ bookingId: string }> {
      const { id } = await hourly.createBooking({ quoteId }, `book-${quoteId}`);
      return { bookingId: id };
    },
    /** What a later end would cost. Nothing changes yet. `end` is the id of an extend option. */
    async previewExtension(bookingId: string, end: string): Promise<ExtensionView> {
      return toExtensionView(await hourly.previewExtension(bookingId, { end }));
    },
    /** The key has the new end in it, so sending it again never adds time twice. */
    async extend(bookingId: string, end: string): Promise<{ end: string }> {
      const { range } = await hourly.extendBooking(bookingId, { end }, `extend-${bookingId}-${end}`);
      return { end: formatDateTime(range.end) };
    },
  };
}
export type HourlyService = ReturnType<typeof createHourlyService>;
