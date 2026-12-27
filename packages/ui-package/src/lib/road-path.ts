import type { MapPoint } from "../components/map-view";

// Follows a line of points, so a car can drive along the road and not straight through buildings.

export type RoadPath = {
  points: MapPoint[];
  /** Metres from the start to each point. */
  metres: number[];
};

const METRES_PER_DEGREE = 111_195;
/** Further away, the car isn't on this road. */
const ON_ROAD_METRES = 40;
/** Two parts of a road can be this close, for example where a ramp crosses it. Then the next part ahead is right. */
const SAME_PLACE_METRES = 3;

/** Metres to the east and north of `origin`. Good enough for one city. */
function toMetres(origin: MapPoint, { lat, lng }: MapPoint) {
  return {
    x: (lng - origin.lng) * METRES_PER_DEGREE * Math.cos((origin.lat * Math.PI) / 180),
    y: (lat - origin.lat) * METRES_PER_DEGREE,
  };
}

export function distanceMetres(a: MapPoint, b: MapPoint): number {
  const { x, y } = toMetres(a, b);
  return Math.hypot(x, y);
}

export function createRoadPath(points: MapPoint[]): RoadPath {
  let total = 0;
  const metres = points.map((point, i) => (total += distanceMetres(points[i - 1] ?? point, point)));
  return { points, metres };
}

/** How far along the road a place is, in metres. Looks only ahead of `from`. undefined when the place isn't on the road. */
export function findOnRoad({ points, metres }: RoadPath, place: MapPoint, from = 0): number | undefined {
  let best: { at: number; offset: number } | undefined;
  for (let i = 1; i < points.length; i++) {
    const [start, end, startsAt = 0] = [points[i - 1], points[i], metres[i - 1]];
    if (!start || !end) continue;
    const line = toMetres(start, end);
    const target = toMetres(start, place);
    const length = Math.hypot(line.x, line.y);
    if (length === 0) continue;
    const share = Math.min(1, Math.max(0, (target.x * line.x + target.y * line.y) / length ** 2));
    const at = startsAt + share * length;
    const offset = Math.hypot(target.x - share * line.x, target.y - share * line.y);
    // Places are rounded to about one metre.
    if (at < from - SAME_PLACE_METRES || offset > ON_ROAD_METRES) continue;
    if (!best || offset < best.offset - SAME_PLACE_METRES) best = { at, offset };
  }
  return best?.at;
}

/** Degrees from north, clockwise. */
function headingFrom(a: MapPoint, b: MapPoint): number {
  const { x, y } = toMetres(a, b);
  return ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360;
}

/** The place after some metres, the direction there, and the road that is left. */
export function lookAhead({ points, metres }: RoadPath, at: number): { point: MapPoint; heading: number; ahead: MapPoint[] } | undefined {
  const next = metres.findIndex((m) => m > at);
  const index = next < 0 ? points.length - 1 : Math.max(1, next);
  const [start, end, startsAt, endsAt] = [points[index - 1], points[index], metres[index - 1], metres[index]];
  if (!start || !end || startsAt === undefined || endsAt === undefined) return undefined;
  const share = endsAt === startsAt ? 1 : Math.min(1, Math.max(0, (at - startsAt) / (endsAt - startsAt)));
  const point = { lat: start.lat + (end.lat - start.lat) * share, lng: start.lng + (end.lng - start.lng) * share };
  return { point, heading: headingFrom(start, end), ahead: [point, ...points.slice(index)] };
}

/** Degrees to turn from one direction to another, the short way round: -180 to 180. */
export const shortestTurn = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180;
