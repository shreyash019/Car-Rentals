import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { pageSchema, toPage } from "@car-rentals/core";
import { toLoadable, toSearchHref, useScrollToList } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

const PATH = "/vehicles";
const PAGE_SIZE = 6;

export function useCarList() {
  const { page: chosen } = pageSchema.parse(Object.fromEntries(useSearchParams()));
  const listRef = useScrollToList(chosen);
  const cars = toLoadable(useQuery({ queryKey: ["partner", "cars"], queryFn: () => services.partnerCars.list() }));
  if (cars.status !== "READY") return cars;
  const { items, ...page } = toPage(cars.data, chosen, PAGE_SIZE);
  return {
    status: "READY",
    listRef,
    cars: items,
    ...page,
    getPageHref: (number: number) => toSearchHref(PATH, { page: number === 1 ? "" : number }),
  } as const;
}
export type CarListState = Extract<ReturnType<typeof useCarList>, { status: "READY" }>;
