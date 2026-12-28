import { useQuery } from "@tanstack/react-query";
import { toLoadable } from "@car-rentals/web-kit";
import { services } from "@/lib/services";
import { useEarningsPage } from "./use-earnings-page";

const PARTNER = { queryKey: ["partner", "earnings"], load: () => services.partnerWork.getEarnings() };
const DRIVER = { queryKey: ["driver", "earnings"], load: () => services.driverTrips.getEarnings() };

export const useEarnings = () => useEarningsPage({ ...PARTNER, path: "/earnings", bookingsPath: "/bookings" });
export const useDriverEarnings = () => useEarningsPage({ ...DRIVER, path: "/driver/earnings", bookingsPath: "/driver/trips" });

/** Only the numbers and the chart, for the first page of a partner or a driver. */
export const usePartnerMoney = () => toLoadable(useQuery({ queryKey: PARTNER.queryKey, queryFn: PARTNER.load, select: ({ money }) => money }));
export const useDriverMoney = () => toLoadable(useQuery({ queryKey: DRIVER.queryKey, queryFn: DRIVER.load, select: ({ money }) => money }));
