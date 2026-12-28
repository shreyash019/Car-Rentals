import { useQuery } from "@tanstack/react-query";
import { toLoadable } from "@car-rentals/web-kit";
import { toCarPath } from "@/features/search";
import { services } from "@/lib/services";

export function usePopularCars() {
  return toLoadable(
    useQuery({
      queryKey: ["popular-cars"],
      queryFn: () => services.search.findPopularCars(),
      select: (cars) => cars.map((car) => ({ ...car, href: toCarPath(car.id) })),
    }),
  );
}
export type PopularCar = Extract<ReturnType<typeof usePopularCars>, { status: "READY" }>["data"][number];
