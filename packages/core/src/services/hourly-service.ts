import type { HourlyGateway } from "../gateways";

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
  };
}
export type HourlyService = ReturnType<typeof createHourlyService>;
