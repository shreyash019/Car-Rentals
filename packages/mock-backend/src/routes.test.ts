import type { Place, Point } from "@car-rentals/contracts";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { SAMPLE_TRIPS } from "./cab";
import { PLACE_OPTIONS, loadPlaces, samplePlace } from "./places";
import { findApproach, findRoute, loadRoads, pointAlong, roadDistanceKm, roadMetres } from "./routes";
import { SAMPLE_TRIP_KM } from "./seed";

/** Delhi with Gurugram, Noida, Ghaziabad and Faridabad. */
const isInNcr = ({ lat, lng }: { lat: number; lng: number }) => lat > 28.3 && lat < 28.8 && lng > 76.9 && lng < 77.6;
const position = ({ lat, lng }: Place) => ({ lat, lng });
/** Good enough for one region. */
const straightKm = (a: Point, b: Point) => Math.hypot((a.lat - b.lat) * 111.2, (a.lng - b.lng) * 97.7);

/** Real distances by road, with some room. */
const KNOWN_TRIPS = [
  ["station", "market", 6, 8],
  ["market", "station", 6, 8],
  ["station", "tech-park", 22, 29],
  ["station", "noida-market", 15, 20],
  ["airport", "expo", 48, 62],
] as const;

beforeAll(loadRoads);

describe("ways by road", () => {
  it.each(KNOWN_TRIPS)("%s to %s follows the roads from pin to pin", (fromId, toId, minKm, maxKm) => {
    const [from, to] = [samplePlace(fromId), samplePlace(toId)];
    const { points, isApproximate } = findRoute(from, to);
    expect(isApproximate).toBe(false);
    expect(points.length).toBeGreaterThanOrEqual(40);
    expect(points.every(isInNcr)).toBe(true);
    expect([points[0], points.at(-1)]).toEqual([position(from), position(to)]);
    const km = roadDistanceKm(from, to);
    expect(km).toBeGreaterThan(minKm);
    expect(km).toBeLessThan(maxKm);
  });

  it("exist between places from the whole list, and none is a strange detour", async () => {
    const places = await loadPlaces();
    for (let i = 0; i < 150; i++) {
      const [from, to] = [places[(i * 1009) % places.length], places[(i * 2003 + 7) % places.length]];
      if (!from || !to || from === to) continue;
      const trip = `${from.label} to ${to.label}`;
      expect(findRoute(from, to).isApproximate, trip).toBe(false);
      expect(roadDistanceKm(from, to), trip).toBeLessThan(3 * straightKm(from, to) + 5);
    }
  });

  it("start and end at every place in the list", async () => {
    // All roads are connected, so a short way to the next place shows that a place can be reached from anywhere.
    const places = [...(await loadPlaces())].sort((a, b) => Math.round((a.lat - b.lat) * 50) || a.lng - b.lng);
    const unreachable = places.filter((place, i) => findRoute(place, places[i + 1] ?? samplePlace("station")).isApproximate);
    expect(unreachable.map((place) => place.label)).toEqual([]);
  }, 30_000);

  it("are a straight line for a place without a road near it", () => {
    const farAway = { lat: 27.2, lng: 78 };
    const market = samplePlace("market");
    expect(findRoute(farAway, market)).toEqual({ points: [farAway, position(market)], isApproximate: true });
    expect(roadDistanceKm(market, market)).toBe(1);
  });

  it("give the distances that the sample trips use", () => {
    for (const { pickup, drop, distanceKm } of SAMPLE_TRIPS) expect(roadDistanceKm(pickup, drop)).toBe(distanceKm);
    expect(roadDistanceKm(samplePlace("station"), samplePlace("tech-park"))).toBe(SAMPLE_TRIP_KM);
  });

  it("bring the driver to any pickup place", () => {
    for (const { id } of PLACE_OPTIONS) {
      const { points, isApproximate } = findApproach(samplePlace(id));
      expect(isApproximate, id).toBe(false);
      expect(points.at(-1)).toEqual(position(samplePlace(id)));
      expect(roadMetres({ points, isApproximate })).toBeGreaterThan(1000);
    }
  });
});

it("draws straight lines when the roads can't be loaded, and then tries again", async () => {
  vi.resetModules();
  vi.doMock("./data/ncr-roads.json", () => {
    throw new Error("offline");
  });
  const fresh = await import("./routes");
  await fresh.loadRoads();
  expect(fresh.findRoute(samplePlace("station"), samplePlace("market")).isApproximate).toBe(true);
  vi.doUnmock("./data/ncr-roads.json");
  await fresh.loadRoads();
  expect(fresh.findRoute(samplePlace("station"), samplePlace("market")).isApproximate).toBe(false);
});

describe("places", () => {
  it("are all in Delhi NCR, once each, with a different name", async () => {
    const places = await loadPlaces();
    expect(places.length).toBeGreaterThan(2500);
    expect(places.every(isInNcr)).toBe(true);
    expect(new Set(places.map((p) => p.id)).size).toBe(places.length);
    expect(new Set(places.map((p) => p.label.toLowerCase())).size).toBe(places.length);
    expect(places.slice(0, PLACE_OPTIONS.length)).toEqual(PLACE_OPTIONS);
    for (const part of ["Gurugram", "Noida", "Ghaziabad", "Faridabad", "New Delhi"]) {
      expect(places.filter((p) => p.area.endsWith(part)).length, part).toBeGreaterThan(50);
    }
  });

  it("have no phone numbers and no doctors, who are real people", async () => {
    const names = (await loadPlaces()).map((p) => p.label).join("\n");
    expect(names).not.toMatch(/\d{6}/);
    expect(names).not.toMatch(/\bdr\b/i);
  });
});

it("knows the place and the direction after a part of the way", () => {
  const corner = [{ lat: 28.6, lng: 77.2 }, { lat: 28.61, lng: 77.2 }, { lat: 28.61, lng: 77.21 }];
  expect(pointAlong(corner, 0)).toEqual({ point: corner[0], heading: 0 });
  expect(pointAlong(corner, 0.25)).toMatchObject({ point: { lng: 77.2 }, heading: 0 });
  expect(pointAlong(corner, 0.9)).toMatchObject({ point: { lat: 28.61 }, heading: 90 });
  expect(pointAlong(corner, 1)).toEqual({ point: corner[2], heading: 90 });
});
