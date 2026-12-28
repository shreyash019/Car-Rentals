import type { Centre, Place, PlaceOption, Price, Vehicle, VehicleType } from "@car-rentals/contracts";
import type { CabSearch, HourlySearch, SelfDriveSearch } from "../forms/search";
import type { CabGateway, FleetGateway, HourlyGateway, PlaceGateway } from "../gateways";
import { toCarView, toPopularCars, type CarView } from "../mappers/cars";
import { formatRange, formatTime, localToUtc, utcToLocal } from "../mappers/date";
import { LENGTHS, toLengthLabel } from "../mappers/length";
import { toPriceView, type PriceView } from "../mappers/price";
import { loadRouteMap, type RouteMapView } from "../mappers/route";
import { CAB_SEATS, VEHICLE_TYPE_LABELS } from "../mappers/state";

const MINUTE_MS = 60_000;
const STEP_MS = 30 * MINUTE_MS;
/** Time a centre or driver needs before the first possible start. */
const NOTICE_MS = 60 * MINUTE_MS;

export type Option = { id: string; label: string; description?: string };

export type SearchOptionsView = {
  places: Option[];
  /** Lengths for hourly bookings, in minutes. */
  lengths: Option[];
  /** Local time, e.g. "2027-01-12T10:00". */
  earliestStart: string;
};
export type CentreOptionsView = { centres: Option[]; earliestStart: string };

export type OfferView = { id: VehicleType; quoteId: string; title: string; detail?: string; price: PriceView };

export type CabOffersView = {
  distance: string;
  map: RouteMapView;
  offers: OfferView[];
};

export type HourlyOffersView = {
  pickup: string;
  when: string;
  /** e.g. "10:42 am". Missing when no car is free. */
  validUntil?: string;
  offers: OfferView[];
};

/** Times are optional, so people can look around first. */
export type CarSearch = Partial<SelfDriveSearch>;

/** `when` is missing when no dates were given. The list then shows every car, free or not. */
export type CarsView = { when?: string; cars: CarView[] };

/** The shortest booking is one hour. */
const LENGTH_OPTIONS: Option[] = LENGTHS.filter((minutes) => minutes >= 60).map((minutes) => ({ id: String(minutes), label: toLengthLabel(minutes) }));

const toOffer = ({ id, vehicleType, price }: { id: string; vehicleType: VehicleType; price: Price }, detail?: string): OfferView => ({
  id: vehicleType,
  quoteId: id,
  title: VEHICLE_TYPE_LABELS[vehicleType],
  detail,
  price: toPriceView(price),
});

const toPlace = ({ id, label, lat, lng }: PlaceOption): Place => ({ id, label, lat, lng });

function toCarViews(vehicles: Vehicle[], centres: Centre[]): CarView[] {
  const centreNames = new Map(centres.map((c) => [c.id, c.name]));
  return vehicles.map((v) => toCarView(v, centreNames.get(v.centreId) ?? ""));
}

export type SearchGateways = { places: PlaceGateway; fleet: FleetGateway; cab: CabGateway; hourly: HourlyGateway };

/** Results are null when a link can't be used any more: the place or centre is gone, or the start is in the past. */
export function createSearchService({ places, fleet, cab, hourly }: SearchGateways, now: () => Date) {
  const isPast = (utc: string) => Date.parse(utc) < now().getTime();
  const toEarliestStart = () => utcToLocal(new Date(Math.ceil((now().getTime() + NOTICE_MS) / STEP_MS) * STEP_MS).toISOString());

  return {
    /** For trips with a driver. */
    async getOptions(): Promise<SearchOptionsView> {
      const placeOptions = await places.listPlaces();
      return {
        places: placeOptions.map(({ id, label, area }) => ({ id, label, description: area })),
        lengths: LENGTH_OPTIONS,
        earliestStart: toEarliestStart(),
      };
    },

    /** For self-drive. The long list of places isn't needed there. */
    async getCentreOptions(): Promise<CentreOptionsView> {
      const centres = await fleet.listCentres();
      return { centres: centres.map(({ id, name, address }) => ({ id, label: name, description: address })), earliestStart: toEarliestStart() };
    },

    async findCabOffers(search: CabSearch): Promise<CabOffersView | null> {
      const options = await places.listPlaces();
      const pickup = options.find((p) => p.id === search.pickup);
      const drop = options.find((p) => p.id === search.drop);
      if (!pickup || !drop) return null;
      const trip = { pickup: toPlace(pickup), drop: toPlace(drop) };
      const [quotes, map] = await Promise.all([cab.getQuotes(trip), loadRouteMap(cab, trip)]);
      return {
        distance: `${quotes[0]?.distanceKm ?? 0} km`,
        map,
        offers: quotes.map((q) => toOffer(q, `${CAB_SEATS[q.vehicleType]} seats · ${q.etaMinutes} min away`)),
      };
    },

    async findHourlyOffers({ pickup, start, minutes, km }: HourlySearch): Promise<HourlyOffersView | null> {
      const place = (await places.listPlaces()).find((p) => p.id === pickup);
      if (!place) return null;
      const startUtc = localToUtc(start);
      if (isPast(startUtc)) return null;
      const range = { start: startUtc, end: new Date(Date.parse(startUtc) + minutes * MINUTE_MS).toISOString() };
      const quotes = await hourly.getQuotes({ pickup: toPlace(place), range, expectedKm: km });
      return {
        pickup: place.label,
        when: formatRange(range),
        validUntil: quotes[0] && formatTime(quotes[0].expiresAt),
        offers: quotes.map((q) => toOffer(q)),
      };
    },

    /** Without times, every car: free or not. */
    async findCars(search: CarSearch = {}): Promise<CarsView | null> {
      const centres = await fleet.listCentres();
      if (search.centre && !centres.some((c) => c.id === search.centre)) return null;
      const range = search.start && search.end ? { start: localToUtc(search.start), end: localToUtc(search.end) } : undefined;
      if (range && isPast(range.start)) return null;
      const vehicles = await fleet.searchVehicles({ centreId: search.centre || undefined, range });
      return { when: range && formatRange(range), cars: toCarViews(vehicles, centres) };
    },

    /** A few cars for the home page. */
    async findPopularCars(): Promise<CarView[]> {
      const [vehicles, centres] = await Promise.all([fleet.searchVehicles({}), fleet.listCentres()]);
      return toPopularCars(toCarViews(vehicles, centres));
    },
  };
}
export type SearchService = ReturnType<typeof createSearchService>;
