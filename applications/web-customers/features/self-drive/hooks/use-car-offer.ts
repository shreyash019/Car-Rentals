import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { selfDriveSearchSchema, toUserError, type SelfDriveSearch, type UserError } from "@car-rentals/core";
import { useOnLeave } from "@car-rentals/web-kit";
import { useLoginLinks, useReturnHref, useSession } from "@/features/auth";
import { useLicence } from "@/features/documents";
import { readForm, searchKey, toCarPath, toChosenTimes, useEditSearch, useSearchResults, type SearchMode } from "@/features/search";
import { services } from "@/lib/services";
import { carKey } from "./use-car";

/** A new price solves these, or explains why this car can't be booked. */
const NEEDS_NEW_PRICE: ReadonlySet<UserError["code"]> = new Set(["QUOTE_EXPIRED", "NOT_FOUND", "VEHICLE_UNAVAILABLE", "CENTRE_CLOSED"]);

const toMode = (vehicleId: string): SearchMode<{ start: string; end: string }, SelfDriveSearch> => ({
  path: toCarPath(vehicleId),
  empty: { start: "", end: "" },
  parse: (form) => selfDriveSearchSchema.safeParse({ centre: "", ...form }).data,
});

/** Price of one car for the times in the link, and what is still needed to book it. */
export function useCarOffer(vehicleId: string) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, isLoading } = useSession();
  const { loginHref } = useLoginLinks();
  const licenceHref = useReturnHref("/account/documents");
  const licence = useLicence();
  const mode = toMode(vehicleId);
  const times = readForm(useSearchParams(), mode.empty);
  const common = { ...useEditSearch(Object.values(times).join()), when: toChosenTimes(times) };
  const results = useSearchResults(mode, { find: (search) => services.selfDrive.getOffer(vehicleId, search), isUsedOnce: true });
  const book = useMutation({
    mutationFn: (quoteId: string) => services.selfDrive.book(quoteId),
    onSuccess({ bookingId }) {
      void queryClient.invalidateQueries();
      router.push(`/checkout/${bookingId}`);
    },
    async onError(error) {
      if (!NEEDS_NEW_PRICE.has(toUserError(error).code)) return;
      void queryClient.invalidateQueries({ queryKey: carKey(vehicleId) });
      // Reset, not only reload: the old price must not stay when there is no new one.
      await queryClient.resetQueries({ queryKey: searchKey(mode.path) });
    },
  });
  useOnLeave(book.reset);

  if (results.status !== "READY") return { ...common, ...results };
  if (isLoading || (user && licence.status === "LOADING")) return { ...common, status: "LOADING" } as const;
  const error = book.error && toUserError(book.error);
  return {
    ...common,
    status: "READY",
    offer: results.data,
    loginHref: user ? undefined : loginHref,
    // If the licence can't be loaded, the backend still checks it when booking.
    licence: user && licence.status === "READY" && !licence.data.isApproved ? { ...licence.data, href: licenceHref } : undefined,
    problem: error ? (NEEDS_NEW_PRICE.has(error.code) ? "That price had expired, so here is a new one. Please book again." : error.message) : undefined,
    isBusy: book.isPending || book.isSuccess,
    onBook: () => book.mutate(results.data.quoteId),
  } as const;
}
export type CarOfferState = Extract<ReturnType<typeof useCarOffer>, { status: "READY" }>;
