import { HOURLY_MODE, useSearchResults } from "@/features/search";
import { services } from "@/lib/services";

export function useHourlyOffers() {
  return useSearchResults(HOURLY_MODE, { find: services.search.findHourlyOffers });
}
