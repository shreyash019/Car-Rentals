import { useSearchParams } from "next/navigation";
import { toSearchHref } from "@car-rentals/web-kit";
import { CAB_MODE, readForm, useSearchResults } from "@/features/search";
import { services } from "@/lib/services";

/** Car types for the trip in the link. Each one links to the confirm page. */
export function useCabOffers() {
  const params = useSearchParams();
  const results = useSearchResults(CAB_MODE, { find: services.search.findCabOffers, isUsedOnce: true });
  if (results.status !== "READY") return results;

  const search = readForm(params, CAB_MODE.empty);
  const offers = results.data.offers.map((offer) => ({
    ...offer,
    href: toSearchHref("/cab/confirm", { quote: offer.quoteId, ...search }),
  }));
  return { ...results, data: { ...results.data, offers } };
}
