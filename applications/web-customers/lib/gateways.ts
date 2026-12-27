import type { Gateways } from "@car-rentals/core";
import { mockGateways } from "@car-rentals/mock-backend";

/** The one place that chooses where data comes from. Swap the mock for HTTP gateways here. */
export const gateways: Gateways = mockGateways;
