import { createServices } from "@car-rentals/core";
import { gateways } from "./gateways";

export const services = createServices(gateways);
