import { services } from "@/lib/services";
import { useEarningsPage } from "./use-earnings-page";

export const useEarnings = () =>
  useEarningsPage({ queryKey: ["partner", "earnings"], load: () => services.partnerWork.getEarnings(), path: "/earnings", bookingsPath: "/bookings" });

export const useDriverEarnings = () =>
  useEarningsPage({ queryKey: ["driver", "earnings"], load: () => services.driverTrips.getEarnings(), path: "/driver/earnings", bookingsPath: "/driver/trips" });
