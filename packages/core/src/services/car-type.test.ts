import type { Booking, Vehicle } from "@car-rentals/contracts";
import { describe, expect, it, vi } from "vitest";
import { findCarType, loadCarTypes } from "./car-type";

const shape = {
  id: "booking-1",
  customerId: "user-1",
  price: { lines: [], totalPaise: 0 },
  range: { start: "2026-12-20T04:30:00.000Z", end: "2026-12-22T04:30:00.000Z" },
  timeline: [],
  createdAt: "2026-12-19T04:30:00.000Z",
};
const place = { label: "Airport", lat: 28.5, lng: 77.1 };
const cab: Booking = { ...shape, mode: "CAB", state: "COMPLETED", pickup: place, drop: place, distanceKm: 4, vehicleType: "PREMIUM" };
const selfDrive: Booking = {
  ...shape,
  mode: "SELF_DRIVE",
  state: "CONFIRMED",
  centreId: "centre-1",
  vehicleId: "vehicle-1",
  depositId: "deposit-1",
  returnFees: { latePerDayPaise: 0, fuelPerEighthPaise: 0 },
  holdExpiresAt: "2026-12-19T04:40:00.000Z",
};
const suv: Vehicle = {
  id: "vehicle-1",
  partnerId: "partner-1",
  centreId: "centre-1",
  name: "Kia Seltos",
  plate: "XX 00 AB 0001",
  type: "SUV",
  year: 2021,
  seats: 5,
  transmission: "MANUAL",
  fuel: "PETROL",
  imageUrls: [],
  dailyRatePaise: 230000,
  rating: 4.1,
  state: "APPROVED",
};

describe("car type of a booking", () => {
  it("comes from the booking when there is a driver", async () => {
    const getVehicle = vi.fn();
    expect(await findCarType(cab, { getVehicle })).toBe("PREMIUM");
    expect(getVehicle).not.toHaveBeenCalled();
  });
  it("comes from the car for self-drive", async () => {
    expect(await findCarType(selfDrive, { getVehicle: async () => suv })).toBe("SUV");
  });
  it("is missing when the car can't be loaded", async () => {
    expect(await findCarType(selfDrive, { getVehicle: () => Promise.reject(new Error("gone")) })).toBeUndefined();
  });
});

describe("car types of a list", () => {
  it("asks for all cars once", async () => {
    const searchVehicles = vi.fn(async () => [suv]);
    const typeOf = await loadCarTypes({ searchVehicles });
    expect([cab, selfDrive, { ...selfDrive, vehicleId: "sold" }].map(typeOf)).toEqual(["PREMIUM", "SUV", undefined]);
    expect(searchVehicles).toHaveBeenCalledTimes(1);
  });
  it("still knows the trips with a driver when the cars can't be loaded", async () => {
    const typeOf = await loadCarTypes({ searchVehicles: () => Promise.reject(new Error("down")) });
    expect([cab, selfDrive].map(typeOf)).toEqual(["PREMIUM", undefined]);
  });
});
