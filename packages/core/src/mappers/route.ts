import type { CabQuoteRequest, TripRoute } from "@car-rentals/contracts";
import type { CabGateway } from "../gateways";
import { toTripMap } from "./trip";

/** `isApproximate`: the line is straight, because the roads aren't known. */
export type RouteMapView = ReturnType<typeof toTripMap> & { isApproximate: boolean };

const toRouteMap = ({ pickup, drop }: CabQuoteRequest, route: TripRoute | null): RouteMapView => {
  const map = toTripMap(pickup, drop);
  return route ? { ...map, route: route.points, isApproximate: route.isApproximate } : { ...map, isApproximate: true };
};

/** A price is useful without its map, so a missing route never becomes an error. */
export async function loadRouteMap(cab: Pick<CabGateway, "getRoute">, trip: CabQuoteRequest): Promise<RouteMapView> {
  return toRouteMap(trip, await cab.getRoute(trip).catch(() => null));
}
