import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toUserError, type TripRequestView } from "@car-rentals/core";
import { toast } from "@car-rentals/ui";
import { services } from "@/lib/services";
import { useSecondsLeft } from "./use-seconds-left";

export function useTripRequest({ bookingId, expiresAt }: Pick<TripRequestView, "bookingId" | "expiresAt">) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const secondsLeft = useSecondsLeft(expiresAt);
  // The time to answer is short, so the buttons wait only for the trips and not for the earnings.
  const reload = () => {
    void queryClient.invalidateQueries({ queryKey: ["driver"], predicate: ({ queryKey }) => queryKey[1] === "earnings" });
    return queryClient.invalidateQueries({ queryKey: ["driver"], predicate: ({ queryKey }) => queryKey[1] !== "earnings" });
  };
  const onError = (error: Error) => {
    toast.error("We couldn't send your answer", { description: toUserError(error).message });
    return reload();
  };
  const accept = useMutation({
    mutationFn: () => services.driverTrips.accept(bookingId),
    async onSuccess() {
      await reload();
      router.push(`/driver/trips/${bookingId}`);
    },
    onError,
  });
  const refuse = useMutation({ mutationFn: () => services.driverTrips.refuse(bookingId), onSuccess: reload, onError });
  const isTimeUp = secondsLeft === 0;
  const isAnswered = accept.isPending || accept.isSuccess || refuse.isPending || refuse.isSuccess;
  return {
    timeLeft: isTimeUp ? "The time is up" : secondsLeft === undefined ? "Answer now" : `Answer within ${secondsLeft} s`,
    isClosed: isTimeUp || isAnswered,
    isAccepting: accept.isPending || accept.isSuccess,
    isRefusing: refuse.isPending,
    onAccept: () => accept.mutate(),
    onRefuse: () => refuse.mutate(),
  };
}
export type TripRequestState = ReturnType<typeof useTripRequest>;
