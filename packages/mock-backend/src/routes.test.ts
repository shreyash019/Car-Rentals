import type { Place } from "@car-rentals/contracts";
import { describe, expect, it } from "vitest";
import { PLACE_OPTIONS, samplePlace } from "./places";
import { findApproach, findRoute, pointAlong, roadDistanceKm } from "./routes";

/** Delhi with Gurugram, Noida, Ghaziabad and Faridabad. */
const isInNcr = ({ lat, lng }: { lat: number; lng: number }) => lat > 28.3 && lat < 28.8 && lng > 76.9 && lng < 77.6;
const position = ({ lat, lng }: Place) => ({ lat, lng });

const SAVED = [
  ["market", 6, 7],
  ["tech-park", 25, 28],
  ["noida-market", 16, 19],
] as const;

describe("saved routes from the station", () => {
  it.each(SAVED)("to %s follows the roads from pin to pin", (id, minKm, maxKm) => {
    const [from, to] = [samplePlace("station"), samplePlace(id)];
    const { points, isApproximate } = findRoute(from, to);
    expect(isApproximate).toBe(false);
    expect(points.length).toBeGreaterThanOrEqual(40);
    expect(points.every(isInNcr)).toBe(true);
    expect([points[0], points.at(-1)]).toEqual([position(from), position(to)]);
    const km = roadDistanceKm(from, to);
    expect(km).toBeGreaterThan(minKm);
    expect(km).toBeLessThan(maxKm);
  });
});

it("draws a straight line when the roads aren't saved, also for the way back", () => {
  const [station, market] = [samplePlace("station"), samplePlace("market")];
  expect(findRoute(market, station)).toEqual({ points: [position(market), position(station)], isApproximate: true });
  const typed = { label: "Somewhere", lat: 28.6, lng: 77.2 };
  expect(findRoute(typed, market).isApproximate).toBe(true);
  expect(roadDistanceKm(typed, typed)).toBe(1);
});

it("has every place in Delhi NCR, with Gurugram and Noida, once each", () => {
  expect(PLACE_OPTIONS.every(isInNcr)).toBe(true);
  expect(PLACE_OPTIONS.map((p) => p.area)).toEqual(expect.arrayContaining(["Gurugram", "Noida", "Greater Noida", "Ghaziabad"]));
  expect(new Set(PLACE_OPTIONS.map((p) => p.id)).size).toBe(PLACE_OPTIONS.length);
});

it("comes to the station along real roads, and to other places in a straight line", () => {
  const station = samplePlace("station");
  const { points, isApproximate } = findApproach(station);
  expect(isApproximate).toBe(false);
  expect(points.length).toBeGreaterThanOrEqual(40);
  expect(points.every(isInNcr)).toBe(true);
  expect(points.at(-1)).toEqual(position(station));
  expect(findApproach(samplePlace("hospital"))).toMatchObject({ isApproximate: true, points: { length: 2 } });
});

it("knows the place and the direction after a part of the way", () => {
  const corner = [{ lat: 28.6, lng: 77.2 }, { lat: 28.61, lng: 77.2 }, { lat: 28.61, lng: 77.21 }];
  expect(pointAlong(corner, 0)).toEqual({ point: corner[0], heading: 0 });
  expect(pointAlong(corner, 0.25)).toMatchObject({ point: { lng: 77.2 }, heading: 0 });
  expect(pointAlong(corner, 0.9)).toMatchObject({ point: { lat: 28.61 }, heading: 90 });
  expect(pointAlong(corner, 1)).toEqual({ point: corner[2], heading: 90 });
});
