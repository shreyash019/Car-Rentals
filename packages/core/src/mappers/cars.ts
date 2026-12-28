import type { TimeRange, Vehicle } from "@car-rentals/contracts";
import type { CarFilterName, CarFilters } from "../forms/cars";
import { utcToLocal } from "./date";
import type { Fact } from "./facts";
import { paiseToRupees } from "./money";
import { toPage, type PageView } from "./page";
import { VEHICLE_TYPE_LABELS } from "./state";

export const TRANSMISSION_LABELS: Record<Vehicle["transmission"], string> = { MANUAL: "Manual", AUTOMATIC: "Automatic" };
export const FUEL_LABELS: Record<Vehicle["fuel"], string> = { PETROL: "Petrol", DIESEL: "Diesel", CNG: "CNG", ELECTRIC: "Electric" };

export type CarView = Pick<Vehicle, "id" | "name" | "type" | "seats" | "transmission" | "fuel" | "rating"> & {
  /** e.g. "Hatchback". */
  typeLabel: string;
  /** e.g. "Automatic". */
  gearboxLabel: string;
  /** e.g. "Diesel". */
  fuelLabel: string;
  /** Address of the first photo. Missing when the car has none. */
  photo?: string;
  /** e.g. "SUV · 5 seats · Automatic · Diesel". */
  details: string;
  centre: string;
  /** Rupees for one day. */
  dailyRate: number;
};

export function toCarView(vehicle: Vehicle, centre: string): CarView {
  const { id, name, type, seats, transmission, fuel, rating, dailyRatePaise, imageUrls } = vehicle;
  return {
    id,
    name,
    type,
    typeLabel: VEHICLE_TYPE_LABELS[type],
    gearboxLabel: TRANSMISSION_LABELS[transmission],
    fuelLabel: FUEL_LABELS[fuel],
    photo: imageUrls[0],
    seats,
    transmission,
    fuel,
    rating,
    details: [VEHICLE_TYPE_LABELS[type], `${seats} seats`, TRANSMISSION_LABELS[transmission], FUEL_LABELS[fuel]].join(" · "),
    centre,
    dailyRate: paiseToRupees(dailyRatePaise),
  };
}

export const toCarFacts = ({ type, seats, transmission, fuel, year }: Vehicle): Fact[] => [
  { label: "Type", value: VEHICLE_TYPE_LABELS[type] },
  { label: "Seats", value: `${seats}` },
  { label: "Gearbox", value: TRANSMISSION_LABELS[transmission] },
  { label: "Fuel", value: FUEL_LABELS[fuel] },
  { label: "Year", value: `${year}` },
];

export const toChoices = (labels: Record<string, string>) => Object.entries(labels).map(([value, label]) => ({ value, label }));
const toOptions = (labels: Record<string, string>, anyLabel: string) => [{ value: "", label: anyLabel }, ...toChoices(labels)];

export const CAR_FILTER_OPTIONS: Record<CarFilterName, { value: string; label: string }[]> = {
  type: toOptions(VEHICLE_TYPE_LABELS, "Any type"),
  gearbox: toOptions(TRANSMISSION_LABELS, "Any gearbox"),
  fuel: toOptions(FUEL_LABELS, "Any fuel"),
  seats: [
    { value: "", label: "Any number" },
    { value: "7", label: "7 or more" },
  ],
  sort: [
    { value: "price", label: "Lowest price first" },
    { value: "price-high", label: "Highest price first" },
    { value: "rating", label: "Best rating first" },
  ],
};

const ORDER: Record<CarFilters["sort"], (a: CarView, b: CarView) => number> = {
  price: (a, b) => a.dailyRate - b.dailyRate,
  "price-high": (a, b) => b.dailyRate - a.dailyRate,
  rating: (a, b) => b.rating - a.rating || a.dailyRate - b.dailyRate,
};

/** The best rated car of each type, from small to large. Bookings aren't counted anywhere yet. */
export function toPopularCars(cars: CarView[]): CarView[] {
  return Object.keys(VEHICLE_TYPE_LABELS).flatMap((type) => cars.filter((car) => car.type === type).sort(ORDER.rating).slice(0, 1));
}

const PAGE_SIZE = 8;

export type CarPageView = PageView<CarView>;

/** One page of the cars that match. */
export function toCarPage(cars: CarView[], { type, gearbox, fuel, seats, sort, page }: CarFilters): CarPageView {
  const found = cars
    .filter(
      (car) =>
        (!type || car.type === type) &&
        (!gearbox || car.transmission === gearbox) &&
        (!fuel || car.fuel === fuel) &&
        (!seats || car.seats >= Number(seats)),
    )
    .sort(ORDER[sort]);
  return toPage(found, page, PAGE_SIZE);
}

/** Days in the city, such as "2027-01-12". Both are included, even when the car is taken for only a part of the day. */
export type TakenDays = { start: string; end: string };
export const toTakenDays = ({ start, end }: TimeRange): TakenDays => ({ start: utcToLocal(start).slice(0, 10), end: utcToLocal(end).slice(0, 10) });
