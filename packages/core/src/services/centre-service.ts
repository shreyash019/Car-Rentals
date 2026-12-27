import type { FleetGateway } from "../gateways";
import { toCarView, type CarView } from "../mappers/cars";
import { toCentreMarker, toCentreView, type CentreMarker, type CentreView } from "../mappers/centre";

export type CentresView = { centres: (CentreView & { cars: string })[]; markers: CentreMarker[] };
export type CentreDetailsView = CentreView & { cars: CarView[] };

const toCount = (cars: number) => (cars === 1 ? "1 car" : `${cars} cars`);

export function createCentreService(fleet: FleetGateway) {
  return {
    async list(): Promise<CentresView> {
      const [centres, vehicles] = await Promise.all([fleet.listCentres(), fleet.searchVehicles({})]);
      return {
        centres: centres.map((c) => ({ ...toCentreView(c), cars: toCount(vehicles.filter((v) => v.centreId === c.id).length) })),
        markers: centres.map(toCentreMarker),
      };
    },
    /** With all its cars, free or not. */
    async get(centreId: string): Promise<CentreDetailsView> {
      const [centre, vehicles] = await Promise.all([fleet.getCentre(centreId), fleet.searchVehicles({ centreId })]);
      return { ...toCentreView(centre), cars: vehicles.map((v) => toCarView(v, centre.name)) };
    },
  };
}
export type CentreService = ReturnType<typeof createCentreService>;
