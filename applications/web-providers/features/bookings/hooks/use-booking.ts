import { useQuery } from "@tanstack/react-query";
import { toLoadable } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

export const useBooking = (bookingId: string) =>
  toLoadable(useQuery({ queryKey: ["partner", "bookings", bookingId], queryFn: () => services.partnerWork.getBooking(bookingId) }));
