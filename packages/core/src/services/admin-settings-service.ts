import type { CentreForm, OfferForm, RatesForm } from "../forms/admin";
import type { AdminSettingsGateway, FleetGateway, InfoGateway } from "../gateways";
import {
  toAdminCentreView,
  toAdminOfferView,
  toCentreInput,
  toOfferInput,
  toRatesForm,
  toSaveRates,
  type AdminCentreView,
  type AdminOfferView,
} from "../mappers/admin-settings";

export function createAdminSettingsService(settings: AdminSettingsGateway, info: InfoGateway, fleet: FleetGateway, now: () => Date) {
  return {
    getRates: async (): Promise<RatesForm> => toRatesForm(await info.getRates()),
    saveRates: async (form: RatesForm): Promise<RatesForm> => toRatesForm(await settings.saveRates(toSaveRates(form))),
    listCentres: async (): Promise<AdminCentreView[]> => (await fleet.listCentres()).map(toAdminCentreView),
    getCentre: async (centreId: string): Promise<AdminCentreView> => toAdminCentreView(await fleet.getCentre(centreId)),
    saveCentre: async (centreId: string, form: CentreForm): Promise<AdminCentreView> => toAdminCentreView(await settings.saveCentre(centreId, toCentreInput(form))),
    listOffers: async (): Promise<AdminOfferView[]> => (await settings.listOffers()).map((offer) => toAdminOfferView(offer, now())),
    /** `offerCount`: offers on the screen. Sending again after an error keeps it, so an offer is never created twice. */
    createOffer: async (form: OfferForm, offerCount: number): Promise<AdminOfferView> =>
      toAdminOfferView(await settings.createOffer(toOfferInput(form), `offer-${form.code}-${offerCount}`), now()),
    endOffer: async (offerId: string): Promise<AdminOfferView> => toAdminOfferView(await settings.endOffer(offerId), now()),
  };
}
export type AdminSettingsService = ReturnType<typeof createAdminSettingsService>;
