import type { Deposit, DocumentRecord } from "@car-rentals/contracts";
import { describe, expect, it } from "vitest";
import { carFilterSchema } from "../forms/cars";
import { toCarPage, toTakenDays, type CarView } from "./cars";
import { toCentreView } from "./centre";
import { toDepositNote, toDepositView } from "./deposit";
import { toLicenceView } from "./licence";

const car = (id: number, more: Partial<CarView> = {}): CarView => ({
  id: `car-${id}`,
  name: `Car ${id}`,
  type: "SEDAN",
  typeLabel: "Sedan",
  gearboxLabel: "Manual",
  fuelLabel: "Petrol",
  seats: 5,
  transmission: "MANUAL",
  fuel: "PETROL",
  rating: 4,
  details: "",
  centre: "Centre",
  dailyRate: 1000 + id,
  ...more,
});
const ids = (cars: CarView[]) => cars.map((c) => c.id);

describe("car filters", () => {
  const cars = [car(1, { rating: 4.2 }), car(2, { type: "SUV", seats: 7, rating: 4.8 }), car(3, { fuel: "ELECTRIC", transmission: "AUTOMATIC", rating: 4.8 })];
  const find = (link: Record<string, string>) => ids(toCarPage(cars, carFilterSchema.parse(link)).items);

  it("shows the cheapest first when nothing is chosen", () => expect(find({})).toEqual(["car-1", "car-2", "car-3"]));

  it.each([
    [{ type: "SUV" }, ["car-2"]],
    [{ seats: "7" }, ["car-2"]],
    [{ gearbox: "AUTOMATIC", fuel: "ELECTRIC" }, ["car-3"]],
    [{ type: "SUV", fuel: "ELECTRIC" }, []],
    [{ sort: "price-high" }, ["car-3", "car-2", "car-1"]],
    [{ sort: "rating" }, ["car-2", "car-3", "car-1"]],
    [{ type: "SPACESHIP", sort: "luck", page: "-4" }, ["car-1", "car-2", "car-3"]],
  ])("%j", (link, expected) => expect(find(link)).toEqual(expected));

  it("splits the cars into pages, and turns a page that is too high into the last one", () => {
    const many = Array.from({ length: 18 }, (_, i) => car(i));
    expect(toCarPage(many, carFilterSchema.parse({ page: "2" }))).toMatchObject({ page: 2, pageCount: 3, total: 18 });
    const last = toCarPage(many, carFilterSchema.parse({ page: "99" }));
    expect(last.page).toBe(3);
    expect(ids(last.items)).toEqual(["car-16", "car-17"]);
  });
});

it("uses city days for taken times", () => {
  expect(toTakenDays({ start: "2027-01-12T20:00:00.000Z", end: "2027-01-14T04:30:00.000Z" })).toEqual({ start: "2027-01-13", end: "2027-01-14" });
});

it("writes opening hours in simple words", () => {
  const centre = { id: "c", name: "Centre", address: "1 Street", phone: "1", place: { label: "Centre", lat: 1, lng: 1 }, opensAt: "08:00", closesAt: "21:30" };
  expect(toCentreView(centre).hours).toBe("8:00 am – 9:30 pm, every day");
  expect(toCentreView({ ...centre, opensAt: "00:00", closesAt: "23:59" }).hours).toBe("Open 24 hours");
});

describe("deposit", () => {
  const deposit: Deposit = {
    id: "d",
    bookingId: "b",
    state: "REFUND_PENDING",
    amountPaise: 5000_00,
    deductionPaise: 100_00,
    extraCharges: [{ reason: "LATE_RETURN", amountPaise: 500_00 }],
    extraChargesPaise: 500_00,
    refundedPaise: 0,
    updatedAt: "2027-01-12T05:00:00.000Z",
  };

  it("explains the result only after the car was checked", () => {
    expect(toDepositView(deposit, "RETURNED").result).toBeUndefined();
    expect(toDepositView(deposit, "INSPECTED").result).toEqual({
      lines: [
        { id: "DEPOSIT", label: "Security deposit", amount: 5000 },
        { id: "DEDUCTION", label: "Agreed deduction", amount: -100 },
        { id: "LATE_RETURN", label: "Late return", amount: -500 },
      ],
      total: 4400,
      totalLabel: "You get back",
    });
  });

  it("leaves out a deduction of zero", () => expect(toDepositNote(5000_00, 0, { latePerDayPaise: 0, fuelPerEighthPaise: 0 })).toMatch(/^You get the whole ₹5,000 deposit back/));
});

describe("licence", () => {
  const document = (state: DocumentRecord["state"]): DocumentRecord => ({
    id: "document-1",
    ownerType: "CUSTOMER",
    ownerId: "user-1",
    kind: "DRIVING_LICENCE",
    fileName: "licence.jpg",
    state,
    updatedAt: "2027-01-12T05:00:00.000Z",
  });

  it.each([
    [null, true, false],
    [document("SUBMITTED"), false, true],
    [document("IN_REVIEW"), false, true],
    [document("REJECTED"), true, false],
    [document("APPROVED"), false, false],
  ])("%j", (record, canUpload, isBeingChecked) => expect(toLicenceView(record)).toMatchObject({ canUpload, isBeingChecked, isApproved: record?.state === "APPROVED" }));
});
