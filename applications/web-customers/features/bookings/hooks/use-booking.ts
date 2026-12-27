import { useQuery } from "@tanstack/react-query";
import { toLoadable } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

export function useBooking(bookingId: string) {
  return toLoadable(useQuery({ queryKey: ["booking", bookingId], queryFn: () => services.bookings.get(bookingId) }));
}
