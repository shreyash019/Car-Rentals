import { useQuery } from "@tanstack/react-query";
import type { AdminBookingDetailsView, ReasonForm } from "@car-rentals/core";
import { toLoadable } from "@car-rentals/web-kit";
import { toHref } from "@/lib/links";
import { services } from "@/lib/services";

const withHrefs = (booking: AdminBookingDetailsView) => ({
  ...booking,
  customer: { ...booking.customer, href: toHref({ type: "CUSTOMER", id: booking.customer.id }) },
  partner: booking.partner && { ...booking.partner, href: toHref({ type: "PARTNER", id: booking.partner.id }) },
});
export type Booking = ReturnType<typeof withHrefs>;

export function useBooking(bookingId: string) {
  const booking = toLoadable(useQuery({ queryKey: ["admin", "bookings", bookingId], queryFn: () => services.adminBookings.get(bookingId) }));
  if (booking.status !== "READY") return booking;
  return { status: "READY", data: withHrefs(booking.data), onCancel: (form: ReasonForm) => services.adminBookings.cancel(bookingId, form) } as const;
}
