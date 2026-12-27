import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toUserError } from "@car-rentals/core";
import { parseDate, toast, type BlockedRange } from "@car-rentals/ui";
import { toLoadable, useOnLeave } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

const toRange = ({ start, end }: { start: string; end: string }): BlockedRange => ({ start: parseDate(start), end: parseDate(end) });

/** When a car is taken, and the days the partner keeps it. */
export function useCarCalendar(vehicleId: string) {
  const queryClient = useQueryClient();
  const [chosen, setChosen] = useState<BlockedRange | null>(null);
  const calendar = toLoadable(useQuery({ queryKey: ["partner", "calendar", vehicleId], queryFn: () => services.partnerCars.getCalendar(vehicleId) }));
  const reload = () => queryClient.invalidateQueries();
  const block = useMutation({
    mutationFn: ({ start, end }: BlockedRange) => services.partnerCars.block(vehicleId, { start: start.toString(), end: end.toString() }),
    async onSuccess() {
      await reload();
      setChosen(null);
      toast.success("These days are blocked");
    },
  });
  const unblock = useMutation({
    mutationFn: (blockId: string) => services.partnerCars.unblock(blockId),
    async onSuccess() {
      await reload();
      toast.success("Customers can book these days again");
    },
  });
  useOnLeave(() => {
    block.reset();
    unblock.reset();
    setChosen(null);
  });
  if (calendar.status !== "READY") return calendar;

  const { name, today, booked, blocks } = calendar.data;
  const error = block.error ?? unblock.error;
  return {
    status: "READY",
    carHref: `/vehicles/${vehicleId}`,
    name,
    calendar: {
      label: `Free and taken days of ${name}`,
      blockedRanges: [...booked, ...blocks].map(toRange),
      minValue: parseDate(today),
      value: chosen,
      onChange(range: BlockedRange) {
        block.reset();
        setChosen(range);
      },
    },
    blocks: blocks.map(({ id, label }) => ({ id, label, isBusy: unblock.isPending && unblock.variables === id })),
    error: error && toUserError(error).message,
    canBlock: chosen !== null,
    isBlocking: block.isPending,
    onBlock: () => chosen && block.mutate(chosen),
    onUnblock: (blockId: string) => unblock.mutate(blockId),
  } as const;
}
export type CarCalendarState = Extract<ReturnType<typeof useCarCalendar>, { status: "READY" }>;
