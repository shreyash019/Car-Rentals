import { useQuery } from "@tanstack/react-query";
import { toLoadable } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

/** Places, lengths and times for trips with a driver. */
export function useSearchOptions() {
  return toLoadable(useQuery({ queryKey: ["search-options"], queryFn: () => services.search.getOptions() }));
}

/** Centres and times for self-drive. */
export function useCentreOptions() {
  return toLoadable(useQuery({ queryKey: ["centre-options"], queryFn: () => services.search.getCentreOptions() }));
}

/** The first possible start, once it is known. */
export function earliestStartOf(options: ReturnType<typeof useSearchOptions> | ReturnType<typeof useCentreOptions>): string {
  return options.status === "READY" ? options.data.earliestStart : "";
}
