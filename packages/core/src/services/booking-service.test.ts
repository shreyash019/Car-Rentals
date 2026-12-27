import type { BookingDetails } from "@car-rentals/contracts";
import { describe, expect, it, vi } from "vitest";
import type { BookingGateway } from "../gateways";
import { createBookingService as createService } from "./booking-service";

const details: BookingDetails = {
  booking: {
    id: "booking-1",
    customerId: "user-1",
    mode: "SELF_DRIVE",
    state: "COMPLETED",
    price: { lines: [{ code: "RENTAL", amountPaise: 180000 }, { code: "SECURITY_DEPOSIT", amountPaise: 500000 }], totalPaise: 680000 },
    range: { start: "2026-12-20T04:30:00.000Z", end: "2026-12-22T04:30:00.000Z" },
    timeline: [
      { state: "PENDING_PAYMENT", at: "2026-12-19T04:30:00.000Z" },
      { state: "COMPLETED", at: "2026-12-22T05:30:00.000Z" },
    ],
    centreId: "centre-1",
    vehicleId: "vehicle-1",
    depositId: "deposit-1",
    returnFees: { latePerDayPaise: 500_00, fuelPerEighthPaise: 400_00 },
    holdExpiresAt: "2026-12-19T04:40:00.000Z",
    createdAt: "2026-12-19T04:30:00.000Z",
  },
  deposit: {
    id: "deposit-1",
    bookingId: "booking-1",
    state: "REFUND_PENDING",
    amountPaise: 500000,
    deductionPaise: 10000,
    extraCharges: [],
    extraChargesPaise: 0,
    refundedPaise: 0,
    updatedAt: "2026-12-22T05:30:00.000Z",
  },
};

const gateway = (): BookingGateway => ({
  listBookings: vi.fn(async () => [details.booking]),
  getBooking: vi.fn(async () => details),
  cancelBooking: vi.fn(async () => details),
  rateTrip: vi.fn(async () => details),
});

const notUsed = vi.fn();
const createBookingService = (bookings: BookingGateway) =>
  createService(
    bookings,
    { listPayments: vi.fn(async () => []), pay: notUsed, getPayment: notUsed },
    { listCentres: vi.fn(async () => []), getCentre: notUsed, searchVehicles: notUsed, getVehicle: notUsed, getBusyTimes: notUsed },
  );

describe("booking service", () => {
  it("keeps booking and deposit states separate", async () => {
    const view = await createBookingService(gateway()).get("booking-1");
    expect(view.state.label).toBe("Completed");
    expect(view.deposit).toMatchObject({ state: { label: "Refund on its way" }, amount: 5000, deduction: 100 });
    expect(view.payment).toBeUndefined();
    expect(view.timeline.map((t) => t.isCurrent)).toEqual([false, true]);
  });

  it("maps a list, and cancels with a key that is the same on every retry", async () => {
    const g = gateway();
    const service = createBookingService(g);
    expect(await service.list()).toEqual([expect.objectContaining({ id: "booking-1", modeLabel: "Self-drive", total: 6800 })]);
    await service.cancel("booking-1");
    await service.cancel("booking-1");
    expect(g.cancelBooking).toHaveBeenNthCalledWith(1, "booking-1", "cancel-booking-1");
    expect(g.cancelBooking).toHaveBeenNthCalledWith(2, "booking-1", "cancel-booking-1");
  });

  it("lets gateway errors through", async () => {
    const g = { ...gateway(), listBookings: async () => Promise.reject(new Error("down")) };
    await expect(createBookingService(g).list()).rejects.toThrow("down");
  });
});
