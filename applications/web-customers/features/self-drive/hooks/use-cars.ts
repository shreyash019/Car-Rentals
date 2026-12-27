import { useRouter, useSearchParams } from "next/navigation";
import { CAR_FILTER_OPTIONS, carFilterSchema, toCarPage, type CarFilterName } from "@car-rentals/core";
import { toSearchHref, useScrollToList } from "@car-rentals/web-kit";
import { NO_FILTERS, SELF_DRIVE_MODE, readForm, toCarPath, useSearchResults } from "@/features/search";
import { services } from "@/lib/services";


const FILTERS: { name: CarFilterName; label: string }[] = [
  { name: "type", label: "Car type" },
  { name: "gearbox", label: "Gearbox" },
  { name: "fuel", label: "Fuel" },
  { name: "seats", label: "Seats" },
  { name: "sort", label: "Sort by" },
];

/** Cars for the search, filters and page in the link. */
export function useCars() {
  const router = useRouter();
  const params = useSearchParams();
  const { findCars } = services.search;
  const results = useSearchResults(SELF_DRIVE_MODE, { find: findCars, findAll: () => findCars() });
  const filters = carFilterSchema.parse(Object.fromEntries(params));
  const listRef = useScrollToList(filters.page);
  if (results.status !== "READY") return results;

  const { when, cars } = results.data;
  const search = readForm(params, SELF_DRIVE_MODE.empty);
  const kept = readForm(params, NO_FILTERS);
  const page = toCarPage(cars, filters);
  const { start, end } = search;

  return {
    status: "READY",
    listRef,
    when,
    hasCars: cars.length > 0,
    ...page,
    cars: page.items.map((car) => ({ ...car, href: toSearchHref(toCarPath(car.id), { start, end }) })),
    filters: FILTERS.map(({ name, label }) => ({
      label,
      options: CAR_FILTER_OPTIONS[name],
      value: filters[name],
      // The page is left out: other cars start at page 1.
      onChange: (value: string) => router.replace(toSearchHref(SELF_DRIVE_MODE.path, { ...search, ...kept, [name]: value }), { scroll: false }),
    })),
    noFiltersHref: toSearchHref(SELF_DRIVE_MODE.path, search),
    getPageHref: (number: number) => toSearchHref(SELF_DRIVE_MODE.path, { ...search, ...kept, page: number === 1 ? "" : number }),
  } as const;
}
export type CarsState = Extract<ReturnType<typeof useCars>, { status: "READY" }>;
