import { describe, expect, it } from "vitest";
import { profileFormSchema } from "../forms/account";
import { bookingFilterSchema } from "../forms/bookings";
import { toProfileForm } from "../services/session-service";
import { toPage } from "./page";

const user = { id: "user-1", name: "Priya Sharma", firstName: "Priya", email: "p@example.com", role: "CUSTOMER", roleLabel: "Customer" } as const;

describe("profile form", () => {
  it("splits the phone number, with or without spaces", () => {
    expect(toProfileForm({ ...user, phone: "+91 00000 00001" })).toEqual({ name: "Priya Sharma", countryCode: "+91", phone: "0000000001" });
    expect(toProfileForm({ ...user, phone: "+15550001234" })).toMatchObject({ countryCode: "+1", phone: "5550001234" });
  });

  it("asks again when the country isn't known, instead of guessing", () => {
    expect(toProfileForm({ ...user, phone: "+4915550001234" })).toMatchObject({ countryCode: "+91", phone: "" });
  });

  it("checks the name and the phone number", () => {
    expect(profileFormSchema.safeParse({ name: " A ", countryCode: "+91", phone: "123" }).error?.issues.map((i) => i.path[0])).toEqual(["name", "phone"]);
  });
});

describe("lists with pages", () => {
  it("ignore nonsense in a link", () => {
    expect(bookingFilterSchema.parse({ tab: "x", mode: "BIKE", page: "-3" })).toEqual({ tab: "active", mode: "", page: 1 });
    expect(bookingFilterSchema.parse({ tab: "past", mode: "CAB", page: "2" })).toEqual({ tab: "past", mode: "CAB", page: 2 });
  });

  it("show the last page when the number is too high", () => {
    expect(toPage([1, 2, 3], 9, 2)).toEqual({ items: [3], total: 3, page: 2, pageCount: 2, pageSize: 2 });
    expect(toPage([], 4, 2)).toMatchObject({ items: [], page: 1, pageCount: 1 });
  });
});
