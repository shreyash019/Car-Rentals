import { useQuery } from "@tanstack/react-query";
import { toLoadable } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

export const usePlatformEarnings = () => toLoadable(useQuery({ queryKey: ["admin", "earnings"], queryFn: () => services.adminBookings.getEarnings() }));
