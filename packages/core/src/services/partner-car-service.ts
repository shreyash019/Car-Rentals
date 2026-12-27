import type { Centre, PartnerVehicle, VehicleInput } from "@car-rentals/contracts";
import type { CarForm, CarFormInput } from "../forms/partner";
import type { FleetGateway, PartnerVehicleGateway } from "../gateways";
import { FUEL_LABELS, TRANSMISSION_LABELS, toCarFacts, toCarView, toChoices, toTakenDays, type CarView, type TakenDays } from "../mappers/cars";
import { toCheckView, type CheckView } from "../mappers/check";
import { formatDate, localToUtc, utcToLocal } from "../mappers/date";
import type { Fact } from "../mappers/facts";
import { fingerprint } from "../mappers/fingerprint";
import { paiseToRupees } from "../mappers/money";
import { VEHICLE_TYPE_LABELS } from "../mappers/state";

const DAY_MS = 24 * 3_600_000;
const OLDEST_CAR_YEARS = 15;

export type PartnerCarView = CarView & { plate: string; check: CheckView; facts: Fact[]; form: CarFormInput };
type Choice = { value: string; label: string };
export type CarFormOptions = Record<"types" | "years" | "seats" | "gearboxes" | "fuels" | "centres", Choice[]>;

export type CarCalendarView = {
  name: string;
  /** Today in the city, e.g. "2027-01-12". */
  today: string;
  booked: TakenDays[];
  /** Days the partner keeps the car. */
  blocks: (TakenDays & { id: string; label: string })[];
};

function toPartnerCarView({ vehicle, documents }: PartnerVehicle, centres: Centre[]): PartnerCarView {
  const { id, name, type, plate, year, seats, transmission, fuel, centreId, dailyRatePaise } = vehicle;
  const centre = centres.find((c) => c.id === centreId)?.name ?? "";
  return {
    ...toCarView(vehicle, centre),
    plate,
    check: toCheckView({ type: "VEHICLE", id }, vehicle, documents),
    facts: [{ label: "Number plate", value: plate }, ...toCarFacts(vehicle), { label: "Centre", value: centre }],
    form: { name, type, plate, year: `${year}`, seats: `${seats}`, transmission, fuel, centreId, dailyRate: `${paiseToRupees(dailyRatePaise)}` },
  };
}

const toInput = ({ year, seats, dailyRate, ...form }: CarForm): VehicleInput => ({
  ...form,
  year: Number(year),
  seats: Number(seats),
  dailyRatePaise: Number(dailyRate) * 100,
});

/** The first moment of a day in the city. */
const startOf = (day: string) => localToUtc(`${day}T00:00`);
const dayLabel = ({ start, end }: TakenDays) => (start === end ? formatDate(startOf(start)) : `${formatDate(startOf(start))} – ${formatDate(startOf(end))}`);

export function createPartnerCarService(gateway: PartnerVehicleGateway, fleet: FleetGateway, now: () => Date) {
  return {
    async list(): Promise<PartnerCarView[]> {
      const [cars, centres] = await Promise.all([gateway.listVehicles(), fleet.listCentres()]);
      return cars.map((car) => toPartnerCarView(car, centres));
    },
    async get(vehicleId: string): Promise<PartnerCarView> {
      const [car, centres] = await Promise.all([gateway.getVehicle(vehicleId), fleet.listCentres()]);
      return toPartnerCarView(car, centres);
    },
    async getFormOptions(): Promise<CarFormOptions> {
      const centres = await fleet.listCentres();
      const thisYear = Number(utcToLocal(now().toISOString()).slice(0, 4));
      const numbers = (from: number, count: number, step: 1 | -1) =>
        Array.from({ length: count }, (_, i) => ({ value: `${from + i * step}`, label: `${from + i * step}` }));
      return {
        types: toChoices(VEHICLE_TYPE_LABELS),
        years: numbers(thisYear, OLDEST_CAR_YEARS + 1, -1),
        seats: numbers(2, 8, 1),
        gearboxes: toChoices(TRANSMISSION_LABELS),
        fuels: toChoices(FUEL_LABELS),
        centres: centres.map(({ id, name }) => ({ value: id, label: name })),
      };
    },
    /** The same details again return the same car, so a retry never adds it twice. */
    async create(form: CarForm): Promise<{ vehicleId: string }> {
      const input = toInput(form);
      const { vehicle } = await gateway.createVehicle(input, `vehicle-${fingerprint(input)}`);
      return { vehicleId: vehicle.id };
    },
    async update(vehicleId: string, form: CarForm): Promise<void> {
      await gateway.updateVehicle(vehicleId, toInput(form));
    },
    async getCalendar(vehicleId: string): Promise<CarCalendarView> {
      const [{ vehicle }, { booked, blocked }] = await Promise.all([gateway.getVehicle(vehicleId), gateway.getAvailability(vehicleId)]);
      return {
        name: vehicle.name,
        today: utcToLocal(now().toISOString()).slice(0, 10),
        booked: booked.map(toTakenDays),
        blocks: blocked.map(({ id, range }) => {
          // A block ends with the first moment of the next day.
          const days = toTakenDays({ start: range.start, end: new Date(Date.parse(range.end) - 1).toISOString() });
          return { id, ...days, label: dayLabel(days) };
        }),
      };
    },
    /** Both days are included. */
    async block(vehicleId: string, { start, end }: TakenDays): Promise<void> {
      const range = { start: startOf(start), end: new Date(Date.parse(startOf(end)) + DAY_MS).toISOString() };
      await gateway.blockTime({ vehicleId, range });
    },
    unblock: (blockId: string): Promise<void> => gateway.unblockTime(blockId),
  };
}
export type PartnerCarService = ReturnType<typeof createPartnerCarService>;
