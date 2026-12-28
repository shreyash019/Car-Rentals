import {
  type AuditEntry,
  REQUIRED_DOCUMENTS,
  type Booking,
  type CabBooking,
  type Centre,
  type CheckState,
  type CheckSubject,
  type Deposit,
  type DocumentRecord,
  type Driver,
  type HourlyBooking,
  type Partner,
  type Payment,
  type SelfDriveBooking,
  type User,
  type Vehicle,
  type VehicleType,
} from "@car-rentals/contracts";
import { localToUtc, utcToLocal } from "@car-rentals/core";
import type { Database } from "./database";
import { toNotifications } from "./notifications";
import { samplePlace } from "./places";
import { sampleHandover, sampleReturn } from "./self-drive";
import { DEFAULT_RATES, depositRefund, priceCab, priceHourly, priceSelfDrive } from "./pricing";

// People, businesses and street addresses here are invented. Only the areas of Delhi NCR are real. Phone numbers and number plates can't be real:
// no Indian number starts with 00000, and no registration office has code 00.

const HOUR_MS = 3_600_000;
const pad = (n: number, size = 2) => String(n).padStart(size, "0");
const phone = (n: number) => `+91 00000 ${pad(n, 5)}`;

const CENTRES: Centre[] = (
  [
    ["Airport Centre", "1 Terminal Road, Aerocity, New Delhi", 28.5488, 77.1208, "00:00", "23:59"],
    ["Connaught Place Centre", "24 Station Street, Connaught Place, New Delhi", 28.6318, 77.2194, "07:00", "22:00"],
    ["Gurugram Centre", "8 Metro Road, Sector 29, Gurugram", 28.4669, 77.0671, "08:00", "21:00"],
    ["Noida Centre", "112 Park Avenue, Sector 18, Noida", 28.5708, 77.3261, "08:00", "20:00"],
    ["Ghaziabad Centre", "5 Garden Cross, Vaishali, Ghaziabad", 28.6472, 77.3347, "08:00", "20:00"],
    ["Faridabad Centre", "77 Orchard Main Road, Old Faridabad", 28.4235, 77.324, "09:00", "20:00"],
  ] as const
).map(([name, address, lat, lng, opensAt, closesAt], i) => ({
  id: `centre-${i + 1}`,
  name,
  address,
  phone: phone(100 + i),
  place: { label: name, lat, lng },
  opensAt,
  closesAt,
}));

const PARTNERS: Partner[] = (
  [
    ["Blue Lotus Cars", "Asha Verma", "APPROVED"],
    ["Hillside Rentals", "Rohan Mehta", "APPROVED"],
    ["Sunrise Mobility", "Neha Kapoor", "APPROVED"],
    ["Metro Wheels", "Imran Sheikh", "APPROVED"],
    ["Coastal Drives", "Leela Nair", "IN_REVIEW"],
    ["Green Mile Cars", "Vikram Rao", "SUBMITTED"],
    ["Silver Oak Travels", "Farah Khan", "REJECTED"],
    ["Northstar Fleet", "Dev Malhotra", "DRAFT"],
  ] as const
).map(([name, contactName, state], i) => ({
  id: `partner-${i + 1}`,
  name,
  contactName,
  email: `partner${i + 1}@example.com`,
  phone: phone(200 + i),
  // The last one has only just made an account.
  address: state === "DRAFT" ? "" : `${10 + i} Market Street, New Delhi`,
  state,
  ...(state === "REJECTED" && { rejectionReason: "The registration number can't be read." }),
}));

const DRIVER_NAMES = [
  "Arjun Das", "Kavita Joshi", "Manoj Pillai", "Sana Ali", "Ravi Shetty",
  "Pooja Menon", "Harish Gowda", "Meera Iyer", "Joseph Mathew", "Anil Yadav",
  "Divya Reddy", "Karan Gill", "Fatima Noor", "Suresh Babu", "Tara Bose",
];
const DRIVER_STATES: Record<number, CheckState> = { 12: "IN_REVIEW", 13: "SUBMITTED", 14: "REJECTED" };

const DRIVERS: Driver[] = DRIVER_NAMES.map((name, i) => ({
  id: `driver-${i + 1}`,
  partnerId: `partner-${(i % 4) + 1}`,
  name,
  email: i === 0 ? "arjun@example.com" : `driver${i + 1}@example.com`,
  phone: phone(300 + i),
  rating: 4 + (i % 10) / 10,
  isOnline: i < 10,
  state: DRIVER_STATES[i] ?? "APPROVED",
  ...(DRIVER_STATES[i] === "REJECTED" && { rejectionReason: "The licence has expired." }),
  ...(i === 11 && { blockedReason: "Three customers complained about unsafe driving. Please call us." }),
}));

type CarSpec = [name: string, type: VehicleType, seats: number, fuel: Vehicle["fuel"], transmission: Vehicle["transmission"], dailyRupees: number];
const CARS: CarSpec[] = [
  ["Maruti Swift", "HATCHBACK", 5, "PETROL", "MANUAL", 900],
  ["Hyundai i20", "HATCHBACK", 5, "PETROL", "AUTOMATIC", 1100],
  ["Tata Tiago EV", "HATCHBACK", 5, "ELECTRIC", "AUTOMATIC", 1200],
  ["Maruti Baleno", "HATCHBACK", 5, "CNG", "MANUAL", 950],
  ["Renault Kwid", "HATCHBACK", 5, "PETROL", "MANUAL", 850],
  ["Honda City", "SEDAN", 5, "PETROL", "AUTOMATIC", 1700],
  ["Hyundai Verna", "SEDAN", 5, "PETROL", "MANUAL", 1600],
  ["Maruti Dzire", "SEDAN", 5, "CNG", "MANUAL", 1300],
  ["Skoda Slavia", "SEDAN", 5, "PETROL", "AUTOMATIC", 1900],
  ["Tata Tigor", "SEDAN", 5, "CNG", "MANUAL", 1250],
  ["Hyundai Creta", "SUV", 5, "DIESEL", "AUTOMATIC", 2400],
  ["Mahindra XUV700", "SUV", 7, "DIESEL", "AUTOMATIC", 3200],
  ["Toyota Innova", "SUV", 7, "DIESEL", "MANUAL", 3000],
  ["Kia Seltos", "SUV", 5, "PETROL", "MANUAL", 2300],
  ["Tata Nexon EV", "SUV", 5, "ELECTRIC", "AUTOMATIC", 2500],
  ["BMW 3 Series", "PREMIUM", 5, "PETROL", "AUTOMATIC", 8500],
  ["Mercedes C-Class", "PREMIUM", 5, "DIESEL", "AUTOMATIC", 9000],
  ["Audi A4", "PREMIUM", 5, "PETROL", "AUTOMATIC", 8800],
  ["Maruti Ertiga", "SUV", 7, "CNG", "MANUAL", 2000],
  ["Volkswagen Virtus", "SEDAN", 5, "PETROL", "MANUAL", 1750],
];
const CAR_STATES: Record<number, CheckState> = { 18: "IN_REVIEW", 19: "REJECTED" };

const VEHICLES: Vehicle[] = CARS.map(([name, type, seats, fuel, transmission, dailyRupees], i) => ({
  id: `vehicle-${i + 1}`,
  partnerId: `partner-${(i % 4) + 1}`,
  centreId: `centre-${(i % 6) + 1}`,
  name,
  type,
  plate: `XX 00 CR ${pad(i + 1, 4)}`,
  year: 2020 + (i % 6),
  seats,
  transmission,
  fuel,
  rating: 3.9 + (i % 11) / 10,
  dailyRatePaise: dailyRupees * 100,
  imageUrls: [],
  state: CAR_STATES[i] ?? "APPROVED",
  ...(CAR_STATES[i] === "REJECTED" && { rejectionReason: "The insurance paper is for another car." }),
}));

const USERS: User[] = [
  { id: "user-1", role: "CUSTOMER", name: "Priya Sharma", email: "priya@example.com", phone: phone(1), licenceState: "APPROVED" },
  { id: "user-2", role: "CUSTOMER", name: "Aman Gupta", email: "aman@example.com", phone: phone(2), licenceState: "IN_REVIEW" },
  { id: "user-3", role: "CUSTOMER", name: "Nisha Thomas", email: "nisha@example.com", phone: phone(3), licenceState: "REJECTED" },
  { id: "user-4", role: "PARTNER", name: "Asha Verma", email: "partner1@example.com", phone: phone(200), partnerId: "partner-1" },
  { id: "user-5", role: "DRIVER", name: "Arjun Das", email: "arjun@example.com", phone: phone(300), driverId: "driver-1" },
  { id: "user-6", role: "ADMIN", name: "Maya Pinto", email: "admin@example.com", phone: phone(6) },
  { id: "user-7", role: "CENTRE_STAFF", name: "Rahul Sen", email: "centre@example.com", phone: phone(7), centreId: "centre-1" },
  { id: "user-8", role: "PARTNER", name: "Leela Nair", email: "partner5@example.com", phone: phone(204), partnerId: "partner-5" },
  { id: "user-9", role: "DRIVER", name: "Ravi Shetty", email: "driver5@example.com", phone: phone(304), driverId: "driver-5" },
];

// Every driver works for the partner of the car, so their numbers differ by a multiple of 4.
// --- Bookings: [customer, car, driver, hours from now, length in hours, states so far] ---

type Path<S> = readonly [S, ...S[]];
type CabSpec = [customer: number, car: number, driver: number, start: number, hours: number, path: Path<CabBooking["state"]>];
type HourlySpec = [customer: number, car: number, driver: number, start: number, hours: number, path: Path<HourlyBooking["state"]>];
type SelfSpec = [customer: number, car: number, start: number, hours: number, path: Path<SelfDriveBooking["state"]>];

const SEARCH = ["REQUESTED", "SEARCHING_DRIVER"] as const;
const ASSIGNED = [...SEARCH, "DRIVER_ASSIGNED"] as const;
const TRIP = [...ASSIGNED, "DRIVER_ARRIVED", "IN_PROGRESS"] as const;

/** From the station to Cyber City by road. Fixed, because the sample data must not wait for the roads. */
export const SAMPLE_TRIP_KM = 23.9;

const CAB_BOOKINGS: CabSpec[] = [
  [2, 0, 0, 0, 1, ["REQUESTED"]],
  [3, 0, 0, 0, 1, SEARCH],
  [1, 1, 1, 0, 1, ASSIGNED],
  [2, 5, 5, 0, 1, [...ASSIGNED, "DRIVER_ARRIVED"]],
  [3, 14, 2, 0, 1, TRIP],
  [1, 7, 3, -50, 1, [...TRIP, "COMPLETED"]],
  [2, 8, 0, -120, 1, [...TRIP, "COMPLETED"]],
  [1, 9, 1, -200, 2, [...TRIP, "COMPLETED"]],
  [1, 0, 0, -75, 1, [...SEARCH, "NO_DRIVER_FOUND"]],
  [2, 0, 0, -99, 1, [...SEARCH, "CANCELLED"]],
];

const PAID = ["PENDING_PAYMENT", "CONFIRMED"] as const;

const HOURLY_BOOKINGS: HourlySpec[] = [
  [2, 10, 0, 30, 4, ["PENDING_PAYMENT"]],
  [1, 11, 0, 72, 8, PAID],
  [2, 12, 4, 0.25, 6, [...PAID, "DRIVER_ASSIGNED"]],
  [3, 13, 9, -1, 5, [...PAID, "DRIVER_ASSIGNED", "IN_PROGRESS"]],
  [1, 14, 6, -150, 4, [...PAID, "DRIVER_ASSIGNED", "IN_PROGRESS", "COMPLETED"]],
  [2, 10, 0, -30, 3, ["PENDING_PAYMENT", "EXPIRED"]],
  [1, 11, 0, -20, 5, [...PAID, "CANCELLED"]],
];

const HANDED_OVER = [...PAID, "READY_FOR_PICKUP", "PICKED_UP"] as const;

// Car 0, 6 and 12 belong to centre 1, where the sample centre staff works.
const SELF_DRIVE_BOOKINGS: SelfSpec[] = [
  [1, 2, 48, 48, ["PENDING_PAYMENT"]],
  [1, 15, 96, 72, PAID],
  [1, 6, 26, 24, [...PAID, "READY_FOR_PICKUP"]],
  [1, 3, -20, 48, HANDED_OVER],
  [1, 0, -60, 48, [...HANDED_OVER, "OVERDUE"]],
  [1, 12, -51, 48, [...HANDED_OVER, "RETURNED"]],
  [1, 16, -75, 72, [...HANDED_OVER, "RETURNED", "INSPECTED"]],
  [1, 4, -240, 48, [...HANDED_OVER, "RETURNED", "INSPECTED", "COMPLETED"]],
  [1, 17, -400, 72, [...HANDED_OVER, "RETURNED", "INSPECTED", "COMPLETED"]],
  [1, 4, -90, 24, ["PENDING_PAYMENT", "EXPIRED"]],
  [1, 2, -140, 24, [...PAID, "CANCELLED"]],
  [1, 3, -170, 24, [...PAID, "READY_FOR_PICKUP", "NO_SHOW"]],
  [2, 9, -300, 24, [...HANDED_OVER, "RETURNED", "INSPECTED", "COMPLETED"]],
  // Ready to be handed over at any time of the day, because centre 1 never closes.
  [1, 6, 0.5, 24, PAID],
];

// Finished bookings of the last weeks, so the earnings pages have something to show. They come last, and the others keep their IDs.
const DAY = 24;
const DONE_CAB = [...TRIP, "COMPLETED"] as const;
const DONE_HOURLY = [...PAID, "DRIVER_ASSIGNED", "IN_PROGRESS", "COMPLETED"] as const;
const DONE_RENTAL = [...HANDED_OVER, "RETURNED", "INSPECTED", "COMPLETED"] as const;

const PAST_CABS: CabSpec[] = [
  [2, 0, 0, -4, 1, DONE_CAB],
  [3, 8, 4, -9, 1, DONE_CAB],
  [2, 12, 0, -9 * DAY, 1, DONE_CAB],
  [3, 5, 1, -10 * DAY, 1, DONE_CAB],
  [2, 4, 8, -16 * DAY, 1, DONE_CAB],
  [3, 10, 2, -23 * DAY, 1, DONE_CAB],
  [2, 8, 0, -30 * DAY, 1, DONE_CAB],
  [3, 7, 3, -38 * DAY, 1, DONE_CAB],
];
/** The customer hasn't paid yet, but the driver has already earned it. */
const UNPAID_CABS: CabSpec[] = [[3, 12, 4, -28, 1, DONE_CAB]];
const PAST_HOURLY: HourlySpec[] = [
  [3, 12, 4, -8, 5, DONE_HOURLY],
  [2, 13, 1, -5 * DAY, 6, DONE_HOURLY],
  [2, 12, 0, -8 * DAY, 8, DONE_HOURLY],
  [3, 8, 4, -15 * DAY, 6, DONE_HOURLY],
  [3, 10, 2, -17 * DAY, 7, DONE_HOURLY],
  [2, 12, 0, -22 * DAY, 8, DONE_HOURLY],
  [3, 11, 3, -29 * DAY, 5, DONE_HOURLY],
  [3, 8, 8, -36 * DAY, 4, DONE_HOURLY],
  [2, 12, 0, -43 * DAY, 9, DONE_HOURLY],
  [2, 5, 1, -45 * DAY, 6, DONE_HOURLY],
];
const PAST_RENTALS: SelfSpec[] = [
  [3, 8, -12 * DAY, 48, DONE_RENTAL],
  [2, 1, -20 * DAY, 72, DONE_RENTAL],
  [3, 12, -26 * DAY, 48, DONE_RENTAL],
  [2, 14, -33 * DAY, 48, DONE_RENTAL],
  [3, 4, -40 * DAY, 96, DONE_RENTAL],
  [2, 11, -47 * DAY, 48, DONE_RENTAL],
  [3, 0, -50 * DAY, 72, DONE_RENTAL],
];

const byIndex = <T>(items: readonly T[], index: number): T => {
  const item = items[index];
  if (item === undefined) throw new Error(`Sample data is wrong: nothing at ${index}`);
  return item;
};

/** Start of a day in the city, some days from now, in UTC. */
const cityDay = (now: Date, days: number) => localToUtc(`${utcToLocal(new Date(now.getTime() + days * 24 * HOUR_MS).toISOString()).slice(0, 10)}T00:00`);

/** Sample data. Dates are set around `now`, so "upcoming" bookings never end up in the past. */
export function seedDatabase(now: Date): Database {
  const base = now.getTime();
  const at = (hours: number) => new Date(base + hours * HOUR_MS).toISOString();
  const bookings: Booking[] = [];
  const payments: Payment[] = [];
  const deposits: Deposit[] = [];

  /** Spreads the states over the last hours before now (or before the trip ended). */
  const timelineOf = <S>(path: Path<S>, lastHours: number, stepHours = 0.1) =>
    path.map((state, i) => ({ state, at: at(lastHours - (path.length - 1 - i) * stepHours) }));

  /** A rental really starts with the handover and ends with the return. Everything else is close to one of them. */
  const rentalTimeline = (path: Path<SelfDriveBooking["state"]>, start: number, hours: number) => {
    const booked = Math.min(start, 0) - 1;
    const end = Math.min(0, start + hours);
    const offsets: Record<SelfDriveBooking["state"], number> = {
      PENDING_PAYMENT: booked,
      CONFIRMED: booked + 0.1,
      EXPIRED: booked + 0.2,
      CANCELLED: booked + 0.2,
      READY_FOR_PICKUP: booked + 0.5,
      PICKED_UP: start,
      OVERDUE: end,
      RETURNED: end,
      NO_SHOW: end,
      // The sample that waits for its refund was checked just now.
      INSPECTED: path.includes("COMPLETED") ? end + 0.1 : 0,
      COMPLETED: end + 0.2,
    };
    return path.map((state) => ({ state, at: at(offsets[state]) }));
  };

  const lastState = <S>(path: Path<S>): S => path[path.length - 1] ?? path[0];

  function addPayment(bookingId: string, amountPaise: number, state: Payment["state"], refundedPaise: number, when: number) {
    const id = `payment-${payments.length + 1}`;
    payments.push({ id, bookingId, amountPaise, state, refundedPaise, createdAt: at(when), updatedAt: at(when) });
    return id;
  }

  const common = (customer: number, start: number, hours: number) => {
    const createdHours = Math.min(start, 0) - 1;
    return {
      id: `booking-${bookings.length + 1}`,
      customerId: `user-${customer}`,
      range: { start: at(start), end: at(start + hours) },
      createdAt: at(createdHours),
    };
  };

  function addCab([customer, car, driver, start, hours, path]: CabSpec, isPaid = true) {
    const vehicle = byIndex(VEHICLES, car);
    const state = lastState(path);
    const hasDriver = path.includes("DRIVER_ASSIGNED");
    const base = common(customer, start, hours);
    const price = priceCab(DEFAULT_RATES, vehicle.type, SAMPLE_TRIP_KM);
    // A cab is requested when its trip starts, so an old trip runs from there. One that is still open ends at "now".
    const timeline = start < 0 ? timelineOf(path, start + (path.length - 1) * 0.2, 0.2) : timelineOf(path, 0);
    bookings.push({
      ...base,
      createdAt: timeline[0]?.at ?? base.createdAt,
      mode: "CAB",
      state,
      price,
      timeline,
      pickup: samplePlace("station"),
      drop: samplePlace("tech-park"),
      distanceKm: SAMPLE_TRIP_KM,
      vehicleType: vehicle.type,
      ...(hasDriver && { vehicleId: vehicle.id, driverId: byIndex(DRIVERS, driver).id, startCode: "4821" }),
      ...(state === "COMPLETED" && isPaid && { paymentId: addPayment(base.id, price.totalPaise, "SUCCEEDED", 0, start + hours) }),
    });
  }

  function addHourly([customer, car, driver, start, hours, path]: HourlySpec) {
    const vehicle = byIndex(VEHICLES, car);
    const state = lastState(path);
    const base = common(customer, start, hours);
    const expectedKm = hours * 10;
    const price = priceHourly(DEFAULT_RATES, vehicle.type, expectedKm, base.range);
    const refunded = state === "CANCELLED";
    bookings.push({
      ...base,
      mode: "HOURLY",
      state,
      price,
      timeline: timelineOf(path, Math.min(0, start + hours)),
      pickup: samplePlace("airport"),
      expectedKm,
      vehicleType: vehicle.type,
      vehicleId: vehicle.id,
      holdExpiresAt: at(state === "PENDING_PAYMENT" ? 1 : Math.min(start, 0)),
      ...(path.includes("DRIVER_ASSIGNED") && { driverId: byIndex(DRIVERS, driver).id, startCode: "7350" }),
      ...(state === "COMPLETED" && {
        finalBill: { usedMinutes: hours * 60, usedKm: expectedKm, price, paidPaise: price.totalPaise, differencePaise: 0 },
      }),
      ...(refunded && { cancelReason: "REQUESTED" as const }),
      ...(path.includes("CONFIRMED") && {
        paymentId: addPayment(base.id, price.totalPaise, refunded ? "REFUNDED" : "SUCCEEDED", refunded ? price.totalPaise : 0, Math.min(start, 0)),
      }),
    });
  }

  function addRental([customer, car, start, hours, path]: SelfSpec) {
    const vehicle = byIndex(VEHICLES, car);
    const state = lastState(path);
    const base = common(customer, start, hours);
    const { price, depositPaise, depositDeductionPaise, returnFees } = priceSelfDrive(DEFAULT_RATES, vehicle.dailyRatePaise, base.range);
    const paid = path.includes("CONFIRMED");
    const depositId = `deposit-${deposits.length + 1}`;
    const updatedAt = at(Math.min(0, start + hours));

    // The damage of one completed booking uses the whole deposit.
    const forfeited = car === 17;
    const extraChargesPaise = forfeited ? depositPaise - depositDeductionPaise : 0;
    // The car never left the centre, so the whole deposit goes back.
    const neverLeft = state === "CANCELLED" || state === "NO_SHOW";
    const settled = depositRefund(depositPaise, depositDeductionPaise, extraChargesPaise);
    const refundedPaise =
      neverLeft ? depositPaise : state === "COMPLETED" ? settled : 0;
    const depositState: Deposit["state"] = !paid
      ? "NOT_PAID"
      : neverLeft
        ? "REFUNDED"
        : state === "INSPECTED"
          ? "REFUND_PENDING"
          : state === "COMPLETED"
            ? forfeited
              ? "FORFEITED"
              : "REFUNDED"
            : "HELD";
    deposits.push({
      id: depositId,
      bookingId: base.id,
      state: depositState,
      amountPaise: depositPaise,
      deductionPaise: depositDeductionPaise,
      extraCharges: forfeited ? [{ reason: "DAMAGE", amountPaise: extraChargesPaise, note: "The front bumper and one light are broken." }] : [],
      extraChargesPaise,
      refundedPaise,
      updatedAt,
    });

    const paymentState: Payment["state"] =
      state === "CANCELLED" ? "REFUNDED" : refundedPaise > 0 ? "PARTIALLY_REFUNDED" : "SUCCEEDED";
    const paymentRefund = state === "CANCELLED" ? price.totalPaise : refundedPaise;
    const timeline = rentalTimeline(path, start, hours);
    const timeOf = (wanted: string) => timeline.find((entry) => entry.state === wanted)?.at;
    const pickedUpAt = timeOf("PICKED_UP");
    const returnedAt = timeOf("RETURNED");
    const handover = pickedUpAt === undefined ? undefined : sampleHandover(pickedUpAt);
    bookings.push({
      ...base,
      mode: "SELF_DRIVE",
      state,
      price,
      timeline,
      returnFees,
      ...(handover && { handover }),
      ...(handover && returnedAt && { returned: sampleReturn(handover, "GOOD", returnedAt) }),
      centreId: vehicle.centreId,
      vehicleId: vehicle.id,
      depositId,
      holdExpiresAt: at(state === "PENDING_PAYMENT" ? 1 : Math.min(start, 0)),
      ...(paid && { paymentId: addPayment(base.id, price.totalPaise, paymentState, paymentRefund, Math.min(start, 0)) }),
      ...(state === "EXPIRED" && { paymentId: addPayment(base.id, price.totalPaise, "FAILED", 0, Math.min(start, 0)) }),
    });
  }

  // The order decides the IDs.
  for (const spec of CAB_BOOKINGS) addCab(spec);
  for (const spec of HOURLY_BOOKINGS) addHourly(spec);
  for (const spec of SELF_DRIVE_BOOKINGS) addRental(spec);
  for (const spec of PAST_CABS) addCab(spec);
  for (const spec of UNPAID_CABS) addCab(spec, false);
  for (const spec of PAST_HOURLY) addHourly(spec);
  for (const spec of PAST_RENTALS) addRental(spec);

  const licence = (n: number, user: string, state: CheckState, rejectionReason?: string): DocumentRecord => ({
    id: `document-${n}`,
    ownerType: "CUSTOMER",
    ownerId: user,
    kind: "DRIVING_LICENCE",
    fileName: "sample-licence.pdf",
    state,
    updatedAt: at(-72),
    ...(rejectionReason && { rejectionReason }),
  });

  /** Papers of a partner, a driver or a car. They were checked together with it. */
  const papers = (ownerType: CheckSubject["type"], { id, state }: { id: string; state: CheckState }): DocumentRecord[] =>
    state === "DRAFT"
      ? []
      : REQUIRED_DOCUMENTS[ownerType].map((kind) => ({
          id: `document-${id}-${kind.toLowerCase()}`,
          ownerType,
          ownerId: id,
          kind,
          fileName: `sample-${kind.toLowerCase().replace("_", "-")}.pdf`,
          state,
          // SUBMITTED ones are new, so nobody has started to check them.
          updatedAt: at(state === "SUBMITTED" ? 0 : -72),
        }));

  const audit = (n: number, hours: number, action: AuditEntry["action"], subject: AuditEntry["subject"], reason?: string): AuditEntry => ({
    id: `audit-${n}`,
    at: at(hours),
    userId: "user-6",
    userName: "Maya Pinto",
    action,
    subject,
    changes: [],
    ...(reason && { reason }),
  });

  const db: Omit<Database, "readNotificationIds"> = {
    version: 13,
    revision: 0,
    sequence: 1000,
    settings: {
      userId: null,
      slowNetwork: false,
      paymentResult: "SUCCESS",
      noDriverFound: false,
      driversAnswer: "AUTO",
      carTakenDuringCheckout: false,
      tripEnd: "ON_TIME",
      carReturn: "GOOD",
    },
    rates: DEFAULT_RATES,
    platformFeeBps: 2000,
    driverShareBps: 4000,
    users: USERS,
    verifications: [],
    partners: PARTNERS,
    drivers: DRIVERS,
    centres: CENTRES,
    vehicles: VEHICLES,
    blockedTimes: [{ id: "block-1", vehicleId: "vehicle-9", range: { start: cityDay(now, 6), end: cityDay(now, 9) } }],
    documents: [
      licence(1, "user-1", "APPROVED"),
      licence(2, "user-2", "IN_REVIEW"),
      licence(3, "user-3", "REJECTED", "The photo is blurred. Please upload a clear one."),
      ...PARTNERS.flatMap((p) => papers("PARTNER", p)),
      ...DRIVERS.flatMap((d) => papers("DRIVER", d)),
      ...VEHICLES.flatMap((v) => papers("VEHICLE", v)),
    ],
    quotes: [],
    bookings,
    payments,
    deposits,
    ratings: [],
    offers: [
      { id: "offer-1", code: "SAMPLE10", mode: "CAB", discountBps: 1000, maxDiscountPaise: 100_00, endsAt: at(24 * 30) },
      { id: "offer-2", code: "SAMPLE15", mode: "HOURLY", discountBps: 1500, maxDiscountPaise: 500_00, endsAt: at(24 * 45) },
      { id: "offer-3", code: "SAMPLE5", mode: "SELF_DRIVE", discountBps: 500, maxDiscountPaise: 300_00, endsAt: at(24 * 60) },
    ],
    supportRequests: [
      {
        id: "problem-1",
        customerId: "user-1",
        topic: "DRIVER",
        bookingId: "booking-6",
        state: "ANSWERED",
        messages: [
          { from: "CUSTOMER", text: "I think I left my umbrella in the car. Can you ask the driver?", at: at(-48) },
          { from: "SUPPORT", text: "The driver has found it. You can collect it at the Connaught Place Centre from 8 am.", at: at(-46) },
        ],
        createdAt: at(-48),
        updatedAt: at(-46),
      },
      {
        id: "problem-2",
        customerId: "user-2",
        topic: "ACCOUNT",
        state: "OPEN",
        messages: [{ from: "CUSTOMER", text: "I sent my driving licence three days ago. When will it be checked?", at: at(-5) }],
        createdAt: at(-5),
        updatedAt: at(-5),
      },
      {
        id: "problem-3",
        customerId: "user-3",
        topic: "PAYMENT",
        state: "CLOSED",
        messages: [
          { from: "CUSTOMER", text: "Do I pay the driver, or in the app?", at: at(-90) },
          { from: "SUPPORT", text: "Always in the app, after the trip. The driver takes no money.", at: at(-89) },
        ],
        createdAt: at(-90),
        updatedAt: at(-88),
      },
    ],
    audit: [
      audit(1, -89, "PROBLEM_ANSWERED", { type: "PROBLEM", id: "problem-3", name: "Nisha Thomas" }),
      audit(2, -72, "CHECK_REJECTED", { type: "CUSTOMER", id: "user-3", name: "Nisha Thomas" }, "The photo is blurred. Please upload a clear one."),
      audit(3, -72, "CHECK_APPROVED", { type: "CUSTOMER", id: "user-1", name: "Priya Sharma" }),
      audit(4, -60, "BLOCKED", { type: "DRIVER", id: "driver-12", name: "Karan Gill" }, "Three customers complained about unsafe driving. Please call us."),
      audit(5, -46, "PROBLEM_ANSWERED", { type: "PROBLEM", id: "problem-1", name: "Priya Sharma" }),
    ],
    preferences: {},
    driverSearches: [],
    refusals: [],
    tripPlaybacks: [],
    unclearPaymentIds: [],
    completedActions: {},
  };

  // Everything from before yesterday was read.
  const isOld = (utc: string) => Date.parse(utc) < base - 24 * HOUR_MS;
  const messages = USERS.filter((u) => u.role === "CUSTOMER").flatMap((u) => toNotifications(db, u.id, new Set()));
  return { ...db, readNotificationIds: messages.filter((m) => isOld(m.createdAt)).map((m) => m.id) };
}
