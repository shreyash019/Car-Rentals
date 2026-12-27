import { describe, expect, it } from "vitest";
import { createRoadPath, findOnRoad, lookAhead, shortestTurn } from "./road-path";

/** About 1112 m to the north, then about 976 m to the east. */
const CORNER = [{ lat: 28.6, lng: 77.2 }, { lat: 28.61, lng: 77.2 }, { lat: 28.61, lng: 77.21 }];

describe("road path", () => {
  it("goes round the corner and not straight to the end", () => {
    const path = createRoadPath(CORNER);
    const total = path.metres.at(-1) ?? 0;
    expect(total).toBeGreaterThan(2050);
    expect(total).toBeLessThan(2120);

    const north = lookAhead(path, 500);
    expect(north?.point.lng).toBeCloseTo(77.2, 6);
    expect(north?.heading).toBeCloseTo(0, 3);
    const east = lookAhead(path, 1500);
    expect(east?.point.lat).toBeCloseTo(28.61, 6);
    expect(east?.heading).toBeCloseTo(90, 3);
    expect(east?.ahead).toEqual([east?.point, CORNER[2]]);
    expect(lookAhead(path, total + 50)?.point).toEqual(CORNER[2]);
  });

  it("finds a place on the road, and nothing far away from it", () => {
    const path = createRoadPath(CORNER);
    expect(findOnRoad(path, { lat: 28.605, lng: 77.2001 })).toBeCloseTo(556, 0);
    expect(findOnRoad(path, { lat: 28.605, lng: 77.205 })).toBeUndefined();
    expect(findOnRoad(createRoadPath([]), { lat: 28.6, lng: 77.2 })).toBeUndefined();
  });

  it("stays on the right side when the road comes back", () => {
    const thereAndBack = createRoadPath([{ lat: 28.6, lng: 77.2 }, { lat: 28.61, lng: 77.2 }, { lat: 28.6, lng: 77.2 }]);
    const place = { lat: 28.605, lng: 77.2 };
    expect(findOnRoad(thereAndBack, place)).toBeCloseTo(556, 0);
    expect(findOnRoad(thereAndBack, place, 1200)).toBeCloseTo(1668, 0);
  });

  it("turns the short way round", () => {
    expect(shortestTurn(350, 10)).toBe(20);
    expect(shortestTurn(10, 350)).toBe(-20);
    expect(shortestTurn(0, 90)).toBe(90);
  });
});
