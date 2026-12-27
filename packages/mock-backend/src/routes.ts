import type { Point, TripRoute } from "@car-rentals/contracts";
import { findWay, readRoadNetwork, type RoadNetwork } from "./road-network";

const EARTH_RADIUS_KM = 6371;
/** Roads are longer than a straight line. */
const ROAD_FACTOR = 1.3;

function straightKm(a: Point, b: Point): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

/** Length by road, also when only the straight line is known. */
export const roadMetres = ({ points, isApproximate }: TripRoute) => lengthKm(points) * (isApproximate ? ROAD_FACTOR : 1) * 1000;
const lengthKm = (points: Point[]) => points.slice(1).reduce((km, point, i) => km + straightKm(points[i] ?? point, point), 0);
const toPoint = ({ lat, lng }: Point): Point => ({ lat, lng });

let network: RoadNetwork | undefined;
let loading: Promise<void> | undefined;

/**
 * Loads the roads once. Every request that needs a way waits for this first. The file is big, so other pages never load it.
 * It never fails: without the roads, all ways are straight lines, and the next request tries again.
 */
export function loadRoads(): Promise<void> {
  loading ??= import("./data/ncr-roads.json").then(
    (file) => {
      network = readRoadNetwork(file.default);
    },
    () => {
      loading = undefined;
    },
  );
  return loading;
}

const straightLine = (from: Point, to: Point): TripRoute => ({ points: [toPoint(from), toPoint(to)], isApproximate: true });

/** Ways that were already found. A live trip asks for the same one every few seconds. */
const MOST_KNOWN = 100;
const known = new Map<string, TripRoute>();

/** Returns `fallback` while the roads aren't loaded, and doesn't remember it. */
function remember(key: string, fallback: TripRoute, find: (roads: RoadNetwork) => TripRoute): TripRoute {
  const old = known.get(key);
  if (old || !network) return old ?? fallback;
  const found = find(network);
  if (known.size >= MOST_KNOWN) known.clear();
  known.set(key, found);
  return found;
}

const keyOf = (...points: Point[]) => points.map(({ lat, lng }) => `${lat},${lng}`).join(" ");

/** The way by road between two places, or a straight line when there is no road near one of them. */
export function findRoute(pickup: Point, drop: Point): TripRoute {
  const fallback = straightLine(pickup, drop);
  return remember(keyOf(pickup, drop), fallback, (roads) => {
    const points = findWay(roads, pickup, drop);
    return points && points.length > 1 ? { points, isApproximate: false } : fallback;
  });
}

/** Road distance for the fare, to one decimal and at least 1 km. */
export function roadDistanceKm(pickup: Point, drop: Point): number {
  return Math.max(1, Math.round(roadMetres(findRoute(pickup, drop)) / 100) / 10);
}

const round = (n: number) => Math.round(n * 100_000) / 100_000;

/** Drivers start about 2 km away, on one of these sides, in degrees. */
const DRIVER_SIDES = [[-0.013, -0.015], [-0.013, 0.015], [0.013, -0.015], [0.013, 0.015]] as const;

/** The way a driver takes to the pickup place. It starts on a road, on the side from which it is shortest. */
export function findApproach(pickup: Point): TripRoute {
  const starts = DRIVER_SIDES.map(([lat, lng]) => ({ lat: round(pickup.lat + lat), lng: round(pickup.lng + lng) }));
  const fallback = straightLine(starts[0] ?? pickup, pickup);
  return remember(`to ${keyOf(pickup)}`, fallback, (roads) => {
    const ways = starts.flatMap((start) => {
      // Without the first point, which is next to the road.
      const points = findWay(roads, start, pickup)?.slice(1) ?? [];
      return points.length > 1 ? [points] : [];
    });
    const shortest = ways.sort((a, b) => lengthKm(a) - lengthKm(b))[0];
    return shortest ? { points: shortest, isApproximate: false } : fallback;
  });
}

/** Degrees from north, clockwise. */
function headingFrom(a: Point, b: Point): number {
  const east = (b.lng - a.lng) * Math.cos((a.lat * Math.PI) / 180);
  return (Math.round((Math.atan2(east, b.lat - a.lat) * 180) / Math.PI) + 360) % 360;
}

/** The place after a part of the way (0 to 1), and the direction of the road there. */
export function pointAlong(points: Point[], part: number): { point: Point; heading: number } {
  let leftKm = lengthKm(points) * Math.min(1, Math.max(0, part));
  let heading = 0;
  for (const [i, to] of points.slice(1).entries()) {
    const from = points[i] ?? to;
    const km = straightKm(from, to);
    if (km === 0) continue;
    heading = headingFrom(from, to);
    if (leftKm < km) {
      const share = leftKm / km;
      return { point: { lat: round(from.lat + (to.lat - from.lat) * share), lng: round(from.lng + (to.lng - from.lng) * share) }, heading };
    }
    leftKm -= km;
  }
  return { point: points.at(-1) ?? { lat: 0, lng: 0 }, heading };
}
