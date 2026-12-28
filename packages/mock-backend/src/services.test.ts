import { createServices, localToUtc, utcToLocal } from "@car-rentals/core";
import { describe, expect, it, vi } from "vitest";
import { START, setUp } from "./test-helpers";

// Services from core, running on the mock backend. START is 10 January 2027, 11:30 am in the city.
function services() {
  const t = setUp();
  return { ...createServices(t.gateways, () => START), demo: t.demo };
}

describe("search service", () => {
  it("changes city time to UTC and back", () => {
    expect(localToUtc("2027-01-12T01:00")).toBe("2027-01-11T19:30:00.000Z");
    expect(utcToLocal("2027-01-11T19:30:00.000Z")).toBe("2027-01-12T01:00");
  });

  it("offers places, centres, lengths and the first possible start", async () => {
    const options = await services().search.getOptions();
    expect(options.earliestStart).toBe("2027-01-10T12:30");
    expect(options.places.length).toBeGreaterThan(5);
    expect(options.lengths.map((l) => l.label)).toEqual(expect.arrayContaining(["1 hour", "1.5 hours", "24 hours (1 day)", "2 days", "30 days"]));
    expect(new Set(options.lengths.map((l) => l.id)).size).toBe(options.lengths.length);
    expect(await services().search.getCentreOptions()).toMatchObject({ earliestStart: "2027-01-10T12:30", centres: { length: 6 } });
  });

  it("finds cab prices for a trip", async () => {
    const result = await services().search.findCabOffers({ pickup: "station", drop: "market" });
    expect(result?.offers.map((o) => o.title)).toEqual(["Hatchback", "Sedan", "SUV", "Premium"]);
    expect(result?.offers[0]).toMatchObject({ detail: "4 seats · 4 min away", price: { total: expect.any(Number) } });
    expect(result?.map.markers.map((m) => m.label)).toEqual(["New Delhi Railway Station", "Khan Market"]);
  });

  it("shows the roads of a saved trip, and still finds prices when the route fails", async () => {
    const trip = { pickup: "station", drop: "noida-market" };
    const t = setUp();
    const { search, cab } = createServices(t.gateways, () => START);
    const saved = await search.findCabOffers(trip);
    expect(saved?.map.isApproximate).toBe(false);
    expect((await cab.getQuote(saved?.offers[0]?.quoteId ?? "")).map).toEqual(saved?.map);

    vi.spyOn(t.gateways.cab, "getRoute").mockRejectedValue(new Error("offline"));
    const withoutRoute = await search.findCabOffers(trip);
    expect(withoutRoute?.offers).toHaveLength(4);
    expect(withoutRoute?.map).toMatchObject({ isApproximate: true, route: { length: 2 } });
  });

  it("finds hourly prices", async () => {
    const result = await services().search.findHourlyOffers({ pickup: "airport", start: "2027-02-01T10:00", minutes: 240, km: 40 });
    expect(result?.when).toBe("1 Feb 2027, 10:00 am – 2:00 pm");
    expect(result?.offers.find((o) => o.id === "SEDAN")?.price.total).toBe(1480);
  });

  it("lists every car without dates, and only free ones with dates", async () => {
    const { search } = services();
    const all = await search.findCars();
    const free = await search.findCars({ centre: "", start: "2027-01-10T12:30", end: "2027-01-11T12:30" });
    expect(all).toMatchObject({ when: undefined });
    expect(all?.cars).toHaveLength(18);
    expect(free?.cars.length).toBeLessThan(18);
    const centre = await search.findCars({ centre: "centre-2", start: "2027-02-10T12:30", end: "2027-02-11T12:30" });
    expect(new Set(centre?.cars.map((c) => c.centre))).toEqual(new Set(["Connaught Place Centre"]));
    expect(all?.cars[0]?.details).toBe("Hatchback · 5 seats · Manual · Petrol");
  });

  it("finds the best rated car of each type", async () => {
    const { search } = services();
    const cars = (await search.findCars())?.cars ?? [];
    const popular = await search.findPopularCars();
    expect(popular.map((c) => c.typeLabel)).toEqual(["Hatchback", "Sedan", "SUV", "Premium"]);
    for (const { type, rating } of popular) expect(rating).toBe(Math.max(...cars.filter((c) => c.type === type).map((c) => c.rating)));
  });

  it("returns null for links that can't be used any more", async () => {
    const { search } = services();
    expect(await search.findHourlyOffers({ pickup: "airport", start: "2027-01-09T10:00", minutes: 60, km: 1 })).toBeNull();
    expect(await search.findCars({ centre: "", start: "2027-01-09T10:00", end: "2027-01-20T10:00" })).toBeNull();
    expect(await search.findCabOffers({ pickup: "station", drop: "moon" })).toBeNull();
    expect(await search.findHourlyOffers({ pickup: "moon", start: "2027-02-01T10:00", minutes: 60, km: 1 })).toBeNull();
    expect(await search.findCars({ centre: "moon", start: "2027-02-01T10:00", end: "2027-02-02T10:00" })).toBeNull();
  });
});

describe("session service", () => {
  it("signs up with a joined phone number and returns a ready-to-show user", async () => {
    const { session, demo } = services();
    demo.changeSettings({ userId: null });
    const { verificationId } = await session.register({
      name: "Test Person", email: "t@example.com", countryCode: "+91", phone: "5550001234", password: "Secret123", confirmPassword: "Secret123", acceptTerms: true,
    });
    expect(await session.verifyRegistration(verificationId, { code: "123456" })).toMatchObject({ firstName: "Test", roleLabel: "Customer" });
    await session.logout();
    expect(await session.getUser()).toBeNull();
  });
});
