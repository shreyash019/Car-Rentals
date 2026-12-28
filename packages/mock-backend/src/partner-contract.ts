import { VehicleInputSchema, type VehicleInput } from "@car-rentals/contracts";
import { expect, it } from "vitest";
import { errorCode, type ContractSetup } from "./gateway-contract";

const CAR: Omit<VehicleInput, "centreId"> = {
  name: "Honda Amaze",
  type: "SEDAN",
  plate: "XX 00 ZZ 0001",
  year: 2025,
  seats: 5,
  transmission: "MANUAL",
  fuel: "PETROL",
  dailyRatePaise: 1_400_00,
};
const DRIVER = { name: "Nila Roy", email: "nila@example.com", phone: "+915550001111" };

/**
 * Rules for the partner gateways. The HTTP gateways must pass these later too.
 * `setUp` must log in an approved partner who has a car with bookings. `days(from, count)` are whole days in the city.
 */
export function describePartnerContract(setUp: () => ContractSetup & { days: (from: number, count: number) => { start: string; end: string } }) {
  const addCar = async ({ gateways }: ContractSetup, change: Partial<VehicleInput> = {}, key = "car-1") => {
    const [centre] = await gateways.fleet.listCentres();
    if (!centre) throw new Error("No sample data");
    return gateways.partnerVehicles.createVehicle({ ...CAR, centreId: centre.id, ...change }, key);
  };

  it("adds a car once, and refuses a number plate that is used", async () => {
    const t = setUp();
    const first = await addCar(t);
    expect(first).toMatchObject({ vehicle: { ...CAR, state: "DRAFT" }, documents: [] });
    expect((await addCar(t)).vehicle.id).toBe(first.vehicle.id);
    expect((await t.gateways.partnerVehicles.listVehicles())[0]).toEqual(first);
    expect(await errorCode(addCar(t, { plate: "XX00 ZZ0001" }, "car-2"))).toBe("PLATE_TAKEN");
    expect(await errorCode(addCar(t, { plate: "xx 00" }, "car-3"))).toBe("VALIDATION_FAILED");
    expect(await errorCode(addCar(t, { plate: "XX 00 ZZ 0002", centreId: "missing" }, "car-4"))).toBe("NOT_FOUND");
  });

  it("sends a car for a check only with all papers, and then nothing can change", async () => {
    const t = setUp();
    const { partner, partnerVehicles } = t.gateways;
    const { vehicle } = await addCar(t);
    const subject = { type: "VEHICLE" as const, id: vehicle.id };
    await partner.saveDocument({ subject, kind: "INSURANCE", fileName: "a.pdf" });
    expect(await errorCode(partner.submitForCheck(subject))).toBe("VALIDATION_FAILED");
    expect(await errorCode(partner.saveDocument({ subject, kind: "DRIVING_LICENCE", fileName: "a.pdf" }))).toBe("VALIDATION_FAILED");
    await partner.saveDocument({ subject, kind: "VEHICLE_REGISTRATION", fileName: "b.pdf" });
    await partner.saveDocument({ subject, kind: "INSURANCE", fileName: "c.pdf" });
    await partner.submitForCheck(subject);
    await partner.submitForCheck(subject);

    const sent = await partnerVehicles.getVehicle(vehicle.id);
    expect(sent.vehicle.state).toBe("SUBMITTED");
    expect(sent.documents.map((d) => [d.fileName, d.state]).sort()).toEqual([["b.pdf", "SUBMITTED"], ["c.pdf", "SUBMITTED"]]);
    expect(await errorCode(partner.saveDocument({ subject, kind: "INSURANCE", fileName: "d.pdf" }))).toBe("INVALID_STATE");
    const details = VehicleInputSchema.parse(sent.vehicle);
    expect(await errorCode(partnerVehicles.updateVehicle(vehicle.id, { ...details, dailyRatePaise: 1_500_00 }))).toBe("INVALID_STATE");
  });

  it("blocks and frees whole days, and doing it twice changes nothing", async () => {
    const t = setUp();
    const { partnerVehicles } = t.gateways;
    const { vehicle } = await addCar(t);
    const input = { vehicleId: vehicle.id, range: t.days(3, 2) };
    const block = await partnerVehicles.blockTime(input);
    expect(await partnerVehicles.blockTime(input)).toEqual(block);
    expect(await partnerVehicles.getAvailability(vehicle.id)).toEqual({ booked: [], blocked: [block] });
    expect(await errorCode(partnerVehicles.blockTime({ ...input, range: t.days(4, 2) }))).toBe("DATES_UNAVAILABLE");
    expect(await errorCode(partnerVehicles.blockTime({ ...input, range: t.days(-3, 1) }))).toBe("VALIDATION_FAILED");
    expect(await errorCode(partnerVehicles.blockTime({ ...input, range: t.range(500, 5) }))).toBe("VALIDATION_FAILED");
    await partnerVehicles.unblockTime(block.id);
    await partnerVehicles.unblockTime(block.id);
    expect((await partnerVehicles.getAvailability(vehicle.id)).blocked).toEqual([]);
  });

  it("adds a driver once, with an account", async () => {
    const { gateways } = setUp();
    const { partnerDrivers } = gateways;
    const { driver } = await partnerDrivers.createDriver(DRIVER, "driver-1");
    expect(driver).toMatchObject({ ...DRIVER, state: "DRAFT", isOnline: false });
    expect((await partnerDrivers.createDriver(DRIVER, "driver-1")).driver.id).toBe(driver.id);
    expect(await errorCode(partnerDrivers.createDriver({ ...DRIVER, email: "NILA@example.com" }, "driver-2"))).toBe("ACCOUNT_EXISTS");
    expect((await partnerDrivers.updateDriver(driver.id, { name: "Nila R", phone: DRIVER.phone })).driver).toMatchObject({ name: "Nila R", email: DRIVER.email });
  });

  it("keeps the name of an approved business, and changes the rest", async () => {
    const { gateways } = setUp();
    const { partner } = await gateways.partner.getAccount();
    const change = { name: partner.name, contactName: "New Contact", phone: "+915550002222", address: "5 New Street" };
    expect((await gateways.partner.updateBusiness(change)).partner).toEqual({ ...partner, ...change });
    expect(await errorCode(gateways.partner.updateBusiness({ ...change, name: "Other Name" }))).toBe("INVALID_STATE");
  });

  it("shows bookings without the start code or the full name", async () => {
    const { gateways } = setUp();
    const bookings = await gateways.partnerWork.listBookings();
    expect(bookings.length).toBeGreaterThan(0);
    const starts = bookings.map((b) => Date.parse(b.range.start));
    expect(starts).toEqual([...starts].sort((a, b) => b - a));
    for (const booking of bookings) {
      expect(booking.customerName).not.toContain(" ");
      expect(booking).not.toHaveProperty("startCode");
      expect(booking).not.toHaveProperty("customerId");
      expect((await gateways.partnerWork.getBooking(booking.id)).booking).toEqual(booking);
    }
  });

  it("pays out exactly what was earned", async () => {
    const { gateways } = setUp();
    const { earnings, payouts } = await gateways.partnerWork.getEarnings();
    const sum = (items: { amountPaise: number }[]) => items.reduce((total, i) => total + i.amountPaise, 0);
    expect(earnings.length).toBeGreaterThan(0);
    expect(sum(payouts)).toBe(sum(earnings));
  });

  it("explains where the money went, with the same totals everywhere", async () => {
    const { gateways } = setUp();
    const { earnings, payouts, totals, split } = await gateways.partnerWork.getEarnings();
    const add = (amounts: number[]) => amounts.reduce((total, paise) => total + paise, 0);
    expect(totals.earnedPaise).toBe(add(earnings.map((e) => e.amountPaise)));
    expect(totals.pendingPaise).toBe(add(payouts.filter((p) => p.state === "PLANNED").map((p) => p.amountPaise)));
    expect(split.feePaise).toBe(add(earnings.map((e) => e.feePaise)));
    expect(split.keptPaise + split.driversPaise).toBe(totals.earnedPaise);
  });

  it("answers for unknown things as if they didn't exist", async () => {
    const { gateways } = setUp();
    const { partnerVehicles, partnerDrivers, partnerWork, partner } = gateways;
    expect(await errorCode(partnerVehicles.getVehicle("missing"))).toBe("NOT_FOUND");
    expect(await errorCode(partnerVehicles.getAvailability("missing"))).toBe("NOT_FOUND");
    expect(await errorCode(partnerDrivers.getDriver("missing"))).toBe("NOT_FOUND");
    expect(await errorCode(partnerWork.getBooking("missing"))).toBe("NOT_FOUND");
    expect(await errorCode(partner.submitForCheck({ type: "PARTNER", id: "missing" }))).toBe("NOT_FOUND");
  });
}
