"use client";

import type { TripRequestView as Request } from "@car-rentals/core";
import { useTripRequest } from "../hooks/use-trip-request";
import { TripRequestView } from "../views/trip-request-view";

export function TripRequest({ request }: { request: Request }) {
  return <TripRequestView request={request} {...useTripRequest(request)} />;
}
