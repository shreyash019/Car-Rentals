import type { FleetGateway, InfoGateway } from "../gateways";
import { toOfferCardView, toPricingView, type OfferCardView, type PricingView } from "../mappers/info";

/** For the information pages. Works without login. */
export function createInfoService(info: InfoGateway, fleet: FleetGateway) {
  return {
    async getPricing(): Promise<PricingView> {
      const [rates, vehicles] = await Promise.all([info.getRates(), fleet.searchVehicles({})]);
      return toPricingView(rates, vehicles);
    },
    async listOffers(): Promise<OfferCardView[]> {
      return (await info.listOffers()).map(toOfferCardView);
    },
  };
}
export type InfoService = ReturnType<typeof createInfoService>;
