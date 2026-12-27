import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toLoadable, useOnLeave } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

const ASK_WHILE_CHECKED_MS = 5_000;

/** One car. Its details show first, and can change after a click. */
export function useCar(vehicleId: string) {
  const [isEditing, setEditing] = useState(false);
  useOnLeave(() => setEditing(false));
  const car = toLoadable(
    useQuery({
      queryKey: ["partner", "cars", vehicleId],
      queryFn: () => services.partnerCars.get(vehicleId),
      refetchInterval: ({ state }) => (state.data?.check.isBeingChecked ? ASK_WHILE_CHECKED_MS : false),
    }),
  );
  if (car.status !== "READY") return car;
  const { check } = car.data;
  return {
    status: "READY",
    car: car.data,
    availabilityHref: `/vehicles/${vehicleId}/availability`,
    isEditing: isEditing && !check.isBeingChecked,
    changeLabel: check.isApproved ? "Change price" : check.canEdit ? "Change details" : undefined,
    onChange: () => setEditing(true),
    onDone: () => setEditing(false),
  } as const;
}
export type CarState = Extract<ReturnType<typeof useCar>, { status: "READY" }>;
