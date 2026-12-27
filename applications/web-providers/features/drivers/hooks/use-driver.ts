import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toLoadable, useOnLeave } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

const ASK_WHILE_CHECKED_MS = 5_000;

/** One driver. Their details show first, and can change after a click. */
export function useDriver(driverId: string) {
  const [isEditing, setEditing] = useState(false);
  useOnLeave(() => setEditing(false));
  const driver = toLoadable(
    useQuery({
      queryKey: ["partner", "drivers", driverId],
      queryFn: () => services.partnerDrivers.get(driverId),
      refetchInterval: ({ state }) => (state.data?.check.isBeingChecked ? ASK_WHILE_CHECKED_MS : false),
    }),
  );
  if (driver.status !== "READY") return driver;
  const { check } = driver.data;
  return {
    status: "READY",
    driver: driver.data,
    isEditing: isEditing && !check.isBeingChecked,
    changeLabel: check.isApproved ? "Change phone number" : check.canEdit ? "Change details" : undefined,
    onChange: () => setEditing(true),
    onDone: () => setEditing(false),
  } as const;
}
export type DriverState = Extract<ReturnType<typeof useDriver>, { status: "READY" }>;
