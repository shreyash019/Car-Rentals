import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toUserError } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { services } from "@/lib/services";

export function useCancelBooking(bookingId: string, what: string) {
  const queryClient = useQueryClient();
  const cancel = useMutation({
    mutationFn: () => services.bookings.cancel(bookingId),
    onSuccess() {
      toast.success(`Your ${what} was cancelled`);
      return queryClient.invalidateQueries();
    },
    onError(error) {
      toast.error(`We couldn't cancel your ${what}`, { description: toUserError(error).message });
      // It may have started in the meantime. Then the page must show that.
      void queryClient.invalidateQueries();
    },
  });
  return async () => {
    await cancel.mutateAsync();
  };
}
