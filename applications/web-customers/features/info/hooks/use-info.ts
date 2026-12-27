import { useQuery } from "@tanstack/react-query";
import { toLoadable } from "@car-rentals/web-kit";
import { services } from "@/lib/services";

export const usePricing = () => toLoadable(useQuery({ queryKey: ["pricing"], queryFn: () => services.info.getPricing() }));
export const useOffers = () => toLoadable(useQuery({ queryKey: ["offers"], queryFn: () => services.info.listOffers() }));
