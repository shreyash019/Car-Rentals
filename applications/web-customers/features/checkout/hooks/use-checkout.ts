import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toUserError, type CheckoutView } from "@car-rentals/core";
import { HOURLY_MODE, SELF_DRIVE_MODE, toSearchHref } from "@/features/search";
import { toLoadable } from "@/lib/loadable";
import { services } from "@/lib/services";
import { useOnLeave } from "@/lib/use-on-leave";
import { checkoutKey } from "./checkout-key";

/** A car is kept for a few minutes only, so notice when that time is over. */
const ASK_WHILE_KEPT_MS = 15_000;

const toSearchAgainHref = ({ mode, searchAgain }: CheckoutView) =>
  mode === "SELF_DRIVE" ? SELF_DRIVE_MODE.path : toSearchHref(HOURLY_MODE.path, searchAgain ?? {});

export function useCheckout(bookingId: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const checkout = toLoadable(
    useQuery({
      queryKey: checkoutKey(bookingId),
      queryFn: () => services.payments.getCheckout(bookingId),
      refetchInterval: ({ state }) => (state.data?.payBy ? ASK_WHILE_KEPT_MS : false),
    }),
  );
  const pay = useMutation({
    mutationFn: () => services.payments.pay(bookingId),
    async onSuccess() {
      // Wait for the new state, so the result page never starts with the old one.
      await queryClient.invalidateQueries({ queryKey: checkoutKey(bookingId) });
      void queryClient.invalidateQueries();
      router.replace(`/checkout/${bookingId}/result`);
    },
    // The car may be gone. Then the page must say so instead of offering to pay again.
    onError: () => queryClient.invalidateQueries({ queryKey: checkoutKey(bookingId) }),
  });

  useOnLeave(pay.reset);

  if (checkout.status !== "READY") return checkout;
  const { data } = checkout;
  // While a payment is on its way, keep the form on screen until the result page opens.
  const isBusy = pay.isPending || pay.isSuccess;
  return {
    status: "READY",
    checkout: data,
    searchAgainHref: toSearchAgainHref(data),
    canPay: isBusy || data.status === "READY" || data.status === "FAILED",
    hasFailed: !isBusy && data.status === "FAILED",
    error: pay.error && toUserError(pay.error).message,
    isBusy,
    onPay: () => pay.mutate(),
  } as const;
}
export type CheckoutState = Extract<ReturnType<typeof useCheckout>, { status: "READY" }>;
