import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { DriverTripDetailsView } from "@car-rentals/core";
import { services } from "@/lib/services";

/** Moves a trip to its next state, and shows the answer at once. */
export function useTripChange<Form>(tripId: string, change: (trips: typeof services.driverTrips, form: Form) => Promise<DriverTripDetailsView>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (form: Form) => change(services.driverTrips, form),
    onSuccess(trip) {
      queryClient.setQueryData(["driver", "trips", tripId], trip);
      return queryClient.invalidateQueries({ queryKey: ["driver"] });
    },
    // The customer may have cancelled in the meantime. Then the page must show that.
    onError: () => void queryClient.invalidateQueries({ queryKey: ["driver"] }),
  });
}
