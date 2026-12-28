import { describe, expect, it } from "vitest";
import type { Booking, CheckState, DocumentRecord, Driver } from "@car-rentals/contracts";
import { toCheckSubject } from "./admin-people";
import type { BookingSummaryView } from "./booking-list";
import { toCheckView } from "./check";
import { toCheckProgress } from "./check-progress";
import { toLicenceView } from "./licence";
import { toRolesView } from "./roles";
import { toCustomerTodos } from "./todo";

const SIDES = { sender: "you", team: "our team" };

describe("steps of a check", () => {
  it.each<[CheckState, number, string | undefined]>([
    ["DRAFT", 0, "Waiting for you"],
    ["SUBMITTED", 1, "Waiting for our team"],
    ["IN_REVIEW", 1, "Waiting for our team"],
    ["APPROVED", 3, undefined],
    ["REJECTED", 0, "Waiting for you"],
  ])("%s is at step %i: %s", (state, current, waitingFor) => {
    const progress = toCheckProgress(state, undefined, SIDES);
    expect(progress).toMatchObject({ current, waitingFor });
    // Only the step that is going on says whose turn it is.
    expect(progress?.steps.map((step) => step.description)).toEqual([0, 1, 2].map((i) => (i === current ? waitingFor : undefined)));
  });

  it("has no steps for someone who is blocked", () => {
    expect(toCheckProgress("APPROVED", "Two late cars.", SIDES)).toBeUndefined();
  });

  it("names the other side, from where the reader stands", () => {
    const driver: Driver = { id: "driver-1", partnerId: "partner-1", name: "Test Driver", phone: "+91 5550001111", email: "driver@example.com", state: "SUBMITTED", isOnline: false, rating: 0 };
    const partnerSees = (state: CheckState) => toCheckView({ type: "DRIVER", id: "driver-1" }, { state }, []).progress?.waitingFor;
    const adminSees = (state: CheckState) => toCheckSubject({ type: "DRIVER", id: "driver-1", driver: { ...driver, state }, partnerName: "Test Cars", documents: [] }).progress?.waitingFor;
    expect([partnerSees("SUBMITTED"), adminSees("SUBMITTED")]).toEqual(["Waiting for our team", "Waiting for you"]);
    expect([partnerSees("DRAFT"), adminSees("DRAFT")]).toEqual(["Waiting for you or the driver", "Waiting for the partner or the driver"]);
  });
});

describe("what a customer has to do", () => {
  const booking = (changes: Partial<BookingSummaryView> & Pick<Booking, "id">): BookingSummaryView => ({
    mode: "CAB",
    modeLabel: "Cab",
    state: { label: "", tone: "info" },
    when: "28 Dec 2026",
    where: "Station → Tech Park",
    total: 1,
    canPay: false,
    needsPayment: false,
    tab: "active",
    startsAt: "",
    ...changes,
  });
  const licence = (state: CheckState): DocumentRecord => ({
    id: "document-1",
    ownerType: "CUSTOMER",
    ownerId: "user-1",
    kind: "DRIVING_LICENCE",
    fileName: "licence.png",
    state,
    updatedAt: "2026-12-28T04:00:00.000Z",
    ...(state === "REJECTED" && { rejectionReason: "The dates can't be read." }),
  });

  it("starts with a late car, then open payments, and ends with a licence that wasn't approved", () => {
    const bookings = [booking({ id: "done" }), booking({ id: "trip", canPay: true, needsPayment: true }), booking({ id: "car", mode: "SELF_DRIVE", canPay: true }), booking({ id: "late", where: "Airport Centre", lateNote: "It should have been back by 9:00 am." })];
    expect(toCustomerTodos(bookings, toLicenceView(licence("REJECTED")))).toMatchObject([
      { title: "Bring the car back to Airport Centre", message: "It should have been back by 9:00 am.", about: { type: "LATE_CAR", id: "late" } },
      { title: "Pay for your finished trip", about: { type: "PAYMENT", id: "trip" } },
      { title: "Pay to keep your booking", about: { type: "PAYMENT", id: "car" } },
      { message: "The dates can't be read.", about: { type: "LICENCE" } },
    ]);
  });

  it("is nothing while a licence is missing, being checked or approved", () => {
    const states = [null, licence("SUBMITTED"), licence("IN_REVIEW"), licence("APPROVED")];
    for (const record of states) expect(toCustomerTodos([booking({ id: "done" })], toLicenceView(record))).toEqual([]);
  });
});

describe("who does what", () => {
  it("starts with the reader", () => {
    expect(toRolesView("ADMIN").roles.map((r) => r.isReader)).toEqual([true, false, false, false]);
    expect(toRolesView("ADMIN").roles[0]?.title).toMatch(/^Admin/);
    expect(toRolesView("CUSTOMER").roles.some((r) => r.isReader)).toBe(false);
    expect(toRolesView().roles).toHaveLength(4);
  });
});
