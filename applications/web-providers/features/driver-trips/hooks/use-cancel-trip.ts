import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toUserError, type DriverTripDetailsView } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { services } from "@/lib/services";

export function useCancelTrip(trip: Pick<DriverTripDetailsView, "id" | "driverId">) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const cancel = useMutation({
    mutationFn: () => services.driverTrips.cancel(trip),
    onSuccess() {
      // This driver can't open the trip any more, so it must not load again.
      router.replace("/driver");
      toast.success("You gave this trip away");
      return queryClient.invalidateQueries({ queryKey: ["driver", "home"] });
    },
    onError(error) {
      toast.error("We couldn't cancel this trip", { description: toUserError(error).message });
      void queryClient.invalidateQueries({ queryKey: ["driver"] });
    },
  });
  return async () => {
    await cancel.mutateAsync();
  };
}
