import { describe, expect, it } from "vitest";
import { toLoginDoor, toLoginHref, toPageAfterLogin, toPageRole, toStartPage } from "./areas";

describe("whose page it is", () => {
  it.each([
    ["/", "CUSTOMER"],
    ["/bookings/booking-1", "CUSTOMER"],
    ["/providers/dashboard", "PARTNER"],
    ["/providers/drivers", "PARTNER"],
    ["/providers/driver", "DRIVER"],
    ["/providers/driver?tab=past", "DRIVER"],
    ["/providers/driver/trips/booking-1", "DRIVER"],
    ["/admin", "ADMIN"],
    ["/admin/centres", "ADMIN"],
    ["/admin/centre-desk/booking-31/handover", "CENTRE_STAFF"],
    ["/administration", "CUSTOMER"],
  ])("%s belongs to %s", (href, role) => expect(toPageRole(href)).toBe(role));

  it("starts every role on a page of its own", () => {
    for (const role of ["CUSTOMER", "PARTNER", "DRIVER", "ADMIN", "CENTRE_STAFF"] as const) expect(toPageRole(toStartPage(role).href)).toBe(role);
  });
});

describe("the page after the login", () => {
  it.each([
    ["CUSTOMER", "/cab?pickup=station", "/cab?pickup=station"],
    ["PARTNER", "/", "/providers/dashboard"],
    ["DRIVER", "/", "/providers/driver"],
    ["ADMIN", "/", "/admin"],
    ["CENTRE_STAFF", "/admin", "/admin/centre-desk"],
    ["CENTRE_STAFF", "/admin/centre-desk/booking-31/handover", "/admin/centre-desk/booking-31/handover"],
    ["ADMIN", "/admin/audit", "/admin/audit"],
    ["PARTNER", "/admin/audit", "/providers/dashboard"],
    ["DRIVER", "/providers/dashboard", "/providers/driver"],
    ["CUSTOMER", "/providers/dashboard", "/"],
  ] as const)("%s who asked for %s gets %s", (role, next, page) => expect(toPageAfterLogin(role, next)).toBe(page));

  it("gives every role a door to the login", () => {
    expect(toLoginDoor("CUSTOMER")).toBe("/login");
    expect(toLoginDoor("DRIVER")).toBe("/login?next=%2Fproviders%2Fdriver");
    expect(toLoginDoor("ADMIN")).toBe("/login?next=%2Fadmin");
  });

  it("is part of the link to the login", () => {
    expect(toLoginHref("providers", "/vehicles")).toBe("/login?next=%2Fproviders%2Fvehicles");
    expect(toLoginHref("admin", "/")).toBe("/login?next=%2Fadmin");
  });
});
