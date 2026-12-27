import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toUserError, type UserError } from "@car-rentals/core";
import { useOnLeave } from "@car-rentals/web-kit";
import { useLoginLinks, useSession } from "@/features/auth";
import { HOURLY_MODE, searchKey, useSearchResults } from "@/features/search";
import { services } from "@/lib/services";

const OLD_PRICES = "Those prices had expired, so here are new ones. Please choose again.";

/** Problems that new prices solve. */
const SOLVED_BY_NEW_PRICES: Partial<Record<UserError["code"], string>> = {
  QUOTE_EXPIRED: OLD_PRICES,
  NOT_FOUND: OLD_PRICES,
  VEHICLE_UNAVAILABLE: "The last car of that type was just taken. These are still free.",
};

/** Car types for the search in the link. Choosing one keeps a car and opens the checkout. */
export function useHourlyOffers() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isLoading } = useSession();
  const { loginHref } = useLoginLinks();
  const results = useSearchResults(HOURLY_MODE, { find: services.search.findHourlyOffers, isUsedOnce: true });
  const book = useMutation({
    mutationFn: (quoteId: string) => services.hourly.book(quoteId),
    onSuccess({ bookingId }) {
      void queryClient.invalidateQueries();
      router.push(`/checkout/${bookingId}`);
    },
    async onError(error) {
      if (SOLVED_BY_NEW_PRICES[toUserError(error).code]) await queryClient.invalidateQueries({ queryKey: searchKey(HOURLY_MODE.path) });
    },
  });
  useOnLeave(book.reset);

  if (results.status !== "READY") return results;
  if (isLoading) return { status: "LOADING" } as const;
  const { offers, ...search } = results.data;
  const error = book.error && toUserError(book.error);
  return {
    status: "READY",
    search,
    offers: offers.map((offer) => ({ ...offer, href: user ? undefined : loginHref })),
    problem: error ? (SOLVED_BY_NEW_PRICES[error.code] ?? error.message) : undefined,
    busyId: book.isPending || book.isSuccess ? book.variables : undefined,
    onChoose: (quoteId: string) => book.mutate(quoteId),
  } as const;
}
