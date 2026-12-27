import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toUserError, type ReasonForm } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { toLoadable, useOnLeave } from "@car-rentals/web-kit";
import { DESK_PATH } from "@/lib/links";
import { services } from "@/lib/services";

/** The handover opens, a car becomes late or a refund ends while the page is open. */
const REFRESH_MS = 20_000;

export function useDeskBooking(bookingId: string) {
  const queryClient = useQueryClient();
  const booking = toLoadable(
    useQuery({ queryKey: ["centre-desk", bookingId], queryFn: () => services.centreDesk.get(bookingId), refetchInterval: REFRESH_MS }),
  );
  const markReady = useMutation({
    mutationFn: () => services.centreDesk.markReady(bookingId),
    async onSuccess() {
      await queryClient.invalidateQueries();
      toast.success("The car is ready");
    },
  });
  useOnLeave(() => markReady.reset());
  return {
    booking,
    links: { desk: DESK_PATH, handover: `${DESK_PATH}/${bookingId}/handover`, takeBack: `${DESK_PATH}/${bookingId}/return` },
    ready: { onReady: () => markReady.mutate(), isBusy: markReady.isPending, error: markReady.error && toUserError(markReady.error).message },
    onRefuse: (form: ReasonForm) => services.centreDesk.refuse(bookingId, form),
  };
}
type DeskBookingState = ReturnType<typeof useDeskBooking>;
export type DeskLinks = DeskBookingState["links"];
export type ReadyAction = DeskBookingState["ready"];
