import { useQuery } from "@tanstack/react-query";
import { toLoadable } from "@car-rentals/web-kit";
import { services } from "@/lib/services";
import { checkoutKey } from "./checkout-key";

const ASK_EVERY_MS = 3000;

/** Keeps asking while the result isn't known. It is never guessed. */
export function usePaymentResult(bookingId: string) {
  return toLoadable(
    useQuery({
      queryKey: checkoutKey(bookingId),
      queryFn: () => services.payments.getCheckout(bookingId),
      refetchInterval: ({ state }) => (state.data?.status === "PROCESSING" ? ASK_EVERY_MS : false),
    }),
  );
}
