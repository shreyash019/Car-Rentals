import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toUserError, type ExtendOption } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { toLoadable } from "@/lib/loadable";
import { services } from "@/lib/services";
import { useOnLeave } from "@/lib/use-on-leave";

/** Choose more time, see what it costs, then confirm. */
export function useExtendBooking(bookingId: string, options: ExtendOption[]) {
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [chosen, setChosen] = useState("");
  // After an extension the list starts later, so the last choice may be gone.
  const end = options.some((o) => o.id === chosen) ? chosen : (options[0]?.id ?? "");
  const preview = toLoadable(
    useQuery({
      queryKey: ["extension", bookingId, end],
      queryFn: () => services.hourly.previewExtension(bookingId, end),
      enabled: isOpen && end !== "",
      // Another booking may take the car at any time, so never show an old answer.
      gcTime: 0,
    }),
  );
  const extend = useMutation({
    mutationFn: () => services.hourly.extend(bookingId, end),
    onSuccess(booking) {
      toast.success("Your booking is longer now", { description: `It ends on ${booking.end}.` });
      setIsOpen(false);
      return queryClient.invalidateQueries();
    },
    // The trip may be over, or the car taken. Then the page and the price must show that.
    onError: () => queryClient.invalidateQueries(),
  });

  function onOpenChange(next: boolean) {
    // Closing doesn't stop a request, so wait for the answer.
    if (extend.isPending) return;
    extend.reset();
    setChosen("");
    setIsOpen(next);
  }
  useOnLeave(() => onOpenChange(false));

  return {
    isOpen,
    onOpenChange,
    options: options.map(({ id, label }) => ({ value: id, label })),
    end,
    onChooseEnd(value: string) {
      extend.reset();
      setChosen(value);
    },
    preview,
    error: extend.error && toUserError(extend.error).message,
    isBusy: extend.isPending,
    onExtend: () => extend.mutate(),
  };
}
export type ExtendBookingState = ReturnType<typeof useExtendBooking>;
