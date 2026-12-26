import { CAB_MODE, useSearchResults } from "@/features/search";
import { services } from "@/lib/services";

export function useCabOffers() {
  return useSearchResults(CAB_MODE, { find: services.search.findCabOffers });
}
