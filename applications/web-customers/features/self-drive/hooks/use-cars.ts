import { SELF_DRIVE_MODE, useSearchResults } from "@/features/search";
import { services } from "@/lib/services";

export function useCars() {
  const { findCars } = services.search;
  return useSearchResults(SELF_DRIVE_MODE, { find: findCars, findAll: () => findCars() });
}
