import { useRouter, useSearchParams } from "next/navigation";
import { skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toUserError, type UserError } from "@car-rentals/core";
import { useLoginLinks, useSession } from "@/features/auth";
import { CAB_MODE, readForm, toSearchHref } from "@/features/search";
import { toLoadable } from "@/lib/loadable";
import { services } from "@/lib/services";
import { useOnLeave } from "@/lib/use-on-leave";

const TOO_OLD: ReadonlySet<UserError["code"]> = new Set(["QUOTE_EXPIRED", "NOT_FOUND"]);

export function useCabConfirm() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useSearchParams();
  const quoteId = params.get("quote");
  const { user } = useSession();
  const { loginHref } = useLoginLinks();

  const quote = toLoadable(
    useQuery({ queryKey: ["cab-quote", quoteId], queryFn: quoteId ? () => services.cab.getQuote(quoteId) : skipToken }),
  );
  const book = useMutation({
    mutationFn: (id: string) => services.cab.book(id),
    onSuccess({ bookingId }) {
      void queryClient.invalidateQueries();
      // "replace": the back button then skips this page, because the price is used now.
      router.replace(`/bookings/${bookingId}/track`);
    },
  });
  useOnLeave(book.reset);
  const bookError = book.error && toUserError(book.error);

  const isTooOld = !quoteId || (quote.status === "ERROR" && TOO_OLD.has(quote.code)) || (bookError && TOO_OLD.has(bookError.code));
  if (isTooOld) {
    return { status: "TOO_OLD", newPriceHref: toSearchHref(CAB_MODE.path, readForm(params, CAB_MODE.empty)) } as const;
  }
  if (quote.status !== "READY") return quote;
  return {
    status: "READY",
    quote: quote.data,
    loginHref: user ? undefined : loginHref,
    error: bookError?.message,
    isBusy: book.isPending || book.isSuccess,
    onConfirm: () => book.mutate(quote.data.id),
  } as const;
}
