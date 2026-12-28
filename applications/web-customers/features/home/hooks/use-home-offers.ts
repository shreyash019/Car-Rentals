import { useQuery } from "@tanstack/react-query";
import { toLoadable } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

const SHOWN = 3;

export function useHomeOffers() {
  return toLoadable(useQuery({ queryKey: ["offers"], queryFn: () => services.info.listOffers(), select: (offers) => offers.slice(0, SHOWN) }));
}
