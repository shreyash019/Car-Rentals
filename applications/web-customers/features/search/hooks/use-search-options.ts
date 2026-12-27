import { useQuery } from "@tanstack/react-query";
import { toLoadable } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

/** Places, centres and times to choose from. */
export function useSearchOptions() {
  return toLoadable(useQuery({ queryKey: ["search-options"], queryFn: () => services.search.getOptions() }));
}

/** The first possible start, once it is known. */
export function earliestStartOf(options: ReturnType<typeof useSearchOptions>): string {
  return options.status === "READY" ? options.data.earliestStart : "";
}
