import type { Place, PlaceOption, Price, Vehicle, VehicleType } from "@car-rentals/contracts";
import type { CabSearch, HourlySearch, SelfDriveSearch } from "../forms/search";
import type { CabGateway, FleetGateway, HourlyGateway, PlaceGateway } from "../gateways";
import { formatRange, localToUtc, utcToLocal } from "../mappers/date";
import { paiseToRupees } from "../mappers/money";
import { toPriceView, type PriceView } from "../mappers/price";
import { VEHICLE_TYPE_LABELS } from "../mappers/state";

const MINUTE_MS = 60_000;
const STEP_MS = 30 * MINUTE_MS;
/** Time a centre or driver needs before the first possible start. */
const NOTICE_MS = 60 * MINUTE_MS;

export type Option = { id: string; label: string; description?: string };

export type SearchOptionsView = {
  places: Option[];
  centres: Option[];
  /** Lengths for hourly bookings, in minutes. */
  lengths: Option[];
  /** Local time, e.g. "2027-01-12T10:00". */
  earliestStart: string;
};

export type OfferView = { id: VehicleType; title: string; detail?: string; price: PriceView };

export type CabOffersView = {
  distance: string;
  map: { markers: { id: string; label: string; kind: "pickup" | "drop"; lat: number; lng: number }[]; route: { lat: number; lng: number }[] };
  offers: OfferView[];
};

export type HourlyOffersView = { pickup: string; when: string; offers: OfferView[] };

export type CarView = {
  id: string;
  name: string;
  /** e.g. "SUV · 5 seats · Automatic · Diesel". */
  details: string;
  centre: string;
  rating: number;
  /** Rupees for one day. */
  dailyRate: number;
};

/** `when` is missing when no dates were given. The list then shows every car, free or not. */
export type CarsView = { when?: string; cars: CarView[] };

function toLengthOption(minutes: number): Option {
  const hours = minutes / 60;
  const days = hours / 24;
  const label = hours > 24 ? `${days} days` : hours === 24 ? "24 hours (1 day)" : `${hours} ${hours === 1 ? "hour" : "hours"}`;
  return { id: String(minutes), label };
}

/** 1 to 24 hours in half-hour steps, then whole days up to 30. */
const LENGTHS: Option[] = [
  ...Array.from({ length: 47 }, (_, i) => 60 + i * 30),
  ...Array.from({ length: 29 }, (_, i) => (i + 2) * 24 * 60),
].map(toLengthOption);

const sentenceCase = (text: string) => text.charAt(0) + text.slice(1).toLowerCase();

function toCarView(vehicle: Vehicle, centreNames: Map<string, string>): CarView {
  const { id, name, type, seats, transmission, fuel, centreId, rating, dailyRatePaise } = vehicle;
  return {
    id,
    name,
    details: [VEHICLE_TYPE_LABELS[type], `${seats} seats`, sentenceCase(transmission), fuel === "CNG" ? fuel : sentenceCase(fuel)].join(" · "),
    centre: centreNames.get(centreId) ?? "",
    rating,
    dailyRate: paiseToRupees(dailyRatePaise),
  };
}

const toOffer = ({ vehicleType, price }: { vehicleType: VehicleType; price: Price }, detail?: string): OfferView => ({
  id: vehicleType,
  title: VEHICLE_TYPE_LABELS[vehicleType],
  detail,
  price: toPriceView(price),
});

const toPlace = ({ label, lat, lng }: PlaceOption): Place => ({ label, lat, lng });

export type SearchGateways = { places: PlaceGateway; fleet: FleetGateway; cab: CabGateway; hourly: HourlyGateway };

/** Results are null when a link can't be used any more: the place or centre is gone, or the start is in the past. */
export function createSearchService({ places, fleet, cab, hourly }: SearchGateways, now: () => Date) {
  const isPast = (utc: string) => Date.parse(utc) < now().getTime();

  return {
    async getOptions(): Promise<SearchOptionsView> {
      const [placeOptions, centres] = await Promise.all([places.listPlaces(), fleet.listCentres()]);
      const earliest = Math.ceil((now().getTime() + NOTICE_MS) / STEP_MS) * STEP_MS;
      return {
        places: placeOptions.map(({ id, label, area }) => ({ id, label, description: area })),
        centres: centres.map(({ id, name, address }) => ({ id, label: name, description: address })),
        lengths: LENGTHS,
        earliestStart: utcToLocal(new Date(earliest).toISOString()),
      };
    },

    async findCabOffers(search: CabSearch): Promise<CabOffersView | null> {
      const options = await places.listPlaces();
      const pickup = options.find((p) => p.id === search.pickup);
      const drop = options.find((p) => p.id === search.drop);
      if (!pickup || !drop) return null;
      const quotes = await cab.getQuotes({ pickup: toPlace(pickup), drop: toPlace(drop) });
      return {
        distance: `${quotes[0]?.distanceKm ?? 0} km`,
        map: {
          markers: [
            { id: "pickup", kind: "pickup", ...toPlace(pickup) },
            { id: "drop", kind: "drop", ...toPlace(drop) },
          ],
          route: [pickup, drop].map(({ lat, lng }) => ({ lat, lng })),
        },
        offers: quotes.map((q) => toOffer(q, `${q.etaMinutes} min away`)),
      };
    },

    async findHourlyOffers({ pickup, start, minutes, km }: HourlySearch): Promise<HourlyOffersView | null> {
      const place = (await places.listPlaces()).find((p) => p.id === pickup);
      if (!place) return null;
      const startUtc = localToUtc(start);
      if (isPast(startUtc)) return null;
      const range = { start: startUtc, end: new Date(Date.parse(startUtc) + minutes * MINUTE_MS).toISOString() };
      const quotes = await hourly.getQuotes({ pickup: toPlace(place), range, expectedKm: km });
      return { pickup: place.label, when: formatRange(range), offers: quotes.map((q) => toOffer(q)) };
    },

    /** Without a search, every car. */
    async findCars(search?: SelfDriveSearch): Promise<CarsView | null> {
      const centres = await fleet.listCentres();
      if (search?.centre && !centres.some((c) => c.id === search.centre)) return null;
      const range = search && { start: localToUtc(search.start), end: localToUtc(search.end) };
      if (range && isPast(range.start)) return null;
      const vehicles = await fleet.searchVehicles({ centreId: search?.centre || undefined, range });
      const centreNames = new Map(centres.map((c) => [c.id, c.name]));
      return { when: range && formatRange(range), cars: vehicles.map((v) => toCarView(v, centreNames)) };
    },
  };
}
export type SearchService = ReturnType<typeof createSearchService>;
