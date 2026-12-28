import { useRouter, useSearchParams } from "next/navigation";
import { CAR_FILTER_OPTIONS, carFilterSchema, toCarPage, type CarFilterName } from "@car-rentals/core";
import { toSearchHref, useScrollToList } from "@car-rentals/web-kit";
import { NO_FILTERS, SELF_DRIVE_MODE, readForm, toCarPath, useSearchResults } from "@/features/search";
import { services } from "@/lib/services";

const FILTERS: { name: Exclude<CarFilterName, "sort">; label: string }[] = [
  { name: "type", label: "Car type" },
  { name: "gearbox", label: "Gearbox" },
  { name: "fuel", label: "Fuel" },
  { name: "seats", label: "Seats" },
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
  // The page is left out: other cars start at page 1.
  const change = (name: CarFilterName) => (value: string) =>
    router.replace(toSearchHref(SELF_DRIVE_MODE.path, { ...search, ...kept, [name]: value }), { scroll: false });

  return {
    status: "READY",
    listRef,
    when,
    hasCars: cars.length > 0,
    ...page,
    cars: page.items.map((car) => ({ ...car, href: toSearchHref(toCarPath(car.id), { start, end }) })),
    filters: FILTERS.map(({ name, label }) => ({ name, label, options: CAR_FILTER_OPTIONS[name], value: filters[name], onChange: change(name) })),
    activeCount: FILTERS.filter(({ name }) => filters[name]).length,
    sort: { options: CAR_FILTER_OPTIONS.sort, value: filters.sort, onChange: change("sort") },
    noFiltersHref: toSearchHref(SELF_DRIVE_MODE.path, { ...search, sort: kept.sort }),
    getPageHref: (number: number) => toSearchHref(SELF_DRIVE_MODE.path, { ...search, ...kept, page: number === 1 ? "" : number }),
  } as const;
}
export type CarsState = Extract<ReturnType<typeof useCars>, { status: "READY" }>;
