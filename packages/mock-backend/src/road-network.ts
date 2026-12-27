import type { Point } from "@car-rentals/contracts";
import { z } from "zod";

// Finds the way by car on the main roads of Delhi NCR. The roads were downloaded once from OpenStreetMap
// (© OpenStreetMap contributors, ODbL) on 2026-12-28. The app never asks a routing service.
// Small streets and turn bans aren't included.

/**
 * `nodes`: places where roads meet, as steps of lat and lng. The first step begins at BASE. One step is 0.00001 degrees.
 * `edges`: for each road its first node (as a step from the one before), its last node (as a step from the first),
 * its kind, the number of points between them, and these points as steps.
 * The kind is a place in SPEEDS_KMH, plus 5 for a ramp, plus 10 for a one-way road.
 */
const RoadFileSchema = z.object({ nodes: z.array(z.int()), edges: z.array(z.int()) });
export type RoadFile = z.infer<typeof RoadFileSchema>;

const BASE = { lat: 2_800_000, lng: 7_600_000 };
const UNITS_PER_DEGREE = 100_000;
/** Motorway, trunk, primary, secondary, tertiary. */
const SPEEDS_KMH = [80, 60, 45, 38, 28];
const RAMP_FACTOR = 0.7;
const FASTEST_MPS = 80 / 3.6;
/** From a place to the road next to it. */
const SLOW_MPS = 2;

const METRES_PER_UNIT = 1.11195;
/** Longitude is narrower than latitude. The same everywhere in one region. */
const LNG_SCALE = Math.cos((28.55 * Math.PI) / 180);

/** A place has to be this close to a road. */
const NEAR_ROAD_METRES = 1500;
/** Roads a little further away than the nearest one may still be the better start, e.g. the other side of a highway. */
const OTHER_ROADS_METRES = 40;

const TURN_SECONDS = 8;
const U_TURN_SECONDS = 60;

/** x is east and y is north, in metres. */
type Spot = { x: number; y: number };
/** One direction of a road. The other direction has the same number, but with the last bit changed. */
type Arc = { from: number; to: number; spots: Spot[]; metres: number; seconds: number };
/** A place next to an arc: `metres` from its start. */
type Stop = { arc: number; metres: number; spot: Spot; seconds: number };

export type RoadNetwork = {
  arcs: (Arc | undefined)[];
  /** Arcs that start at a node. */
  leaving: number[][];
};

const toSpot = ({ lat, lng }: Point): Spot => ({
  x: (lng * UNITS_PER_DEGREE - BASE.lng) * METRES_PER_UNIT * LNG_SCALE,
  y: (lat * UNITS_PER_DEGREE - BASE.lat) * METRES_PER_UNIT,
});
const toPoint = ({ x, y }: Spot): Point => ({
  lat: Math.round(y / METRES_PER_UNIT + BASE.lat) / UNITS_PER_DEGREE,
  lng: Math.round(x / METRES_PER_UNIT / LNG_SCALE + BASE.lng) / UNITS_PER_DEGREE,
});
const apart = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);

export function readRoadNetwork(file: unknown): RoadNetwork {
  const { nodes, edges } = RoadFileSchema.parse(file);
  const unit = (lat: number, lng: number): Spot => ({ x: lng * METRES_PER_UNIT * LNG_SCALE, y: lat * METRES_PER_UNIT });

  const units: { lat: number; lng: number }[] = [];
  let [lat, lng] = [0, 0];
  for (let i = 0; i < nodes.length; i += 2) {
    lat += nodes[i] ?? 0;
    lng += nodes[i + 1] ?? 0;
    units.push({ lat, lng });
  }

  const arcs: (Arc | undefined)[] = [];
  const leaving: number[][] = units.map(() => []);
  function addArc(arc: Arc) {
    leaving[arc.from]?.push(arcs.length);
    arcs.push(arc);
  }

  let from = 0;
  for (let i = 0; i < edges.length; ) {
    from += edges[i] ?? 0;
    const to = from + (edges[i + 1] ?? 0);
    const kind = edges[i + 2] ?? 0;
    const between = edges[i + 3] ?? 0;
    i += 4;
    const [start, end] = [units[from], units[to]];
    if (!start || !end) throw new Error("The road file is broken");
    const spots = [unit(start.lat, start.lng)];
    let at = start;
    for (let k = 0; k < between; k++, i += 2) {
      at = { lat: at.lat + (edges[i] ?? 0), lng: at.lng + (edges[i + 1] ?? 0) };
      spots.push(unit(at.lat, at.lng));
    }
    spots.push(unit(end.lat, end.lng));

    const metres = spots.reduce((sum, spot, k) => sum + apart(spots[k - 1] ?? spot, spot), 0);
    const kmh = (SPEEDS_KMH[kind % 5] ?? 28) * (kind % 10 >= 5 ? RAMP_FACTOR : 1);
    const seconds = metres / (kmh / 3.6);
    addArc({ from, to, spots, metres, seconds });
    if (kind < 10) addArc({ from: to, to: from, spots: [...spots].reverse(), metres, seconds });
    else arcs.push(undefined);
  }
  return { arcs, leaving };
}

/** The nearest spot on a road, and how far along it that is. */
function closestOn({ spots }: Arc, place: Spot): { metres: number; spot: Spot; offset: number } {
  let best = { metres: 0, spot: place, offset: Infinity };
  let before = 0;
  for (let i = 1; i < spots.length; i++) {
    const [a, b] = [spots[i - 1], spots[i]];
    if (!a || !b) continue;
    const length = apart(a, b);
    const along = length === 0 ? 0 : ((place.x - a.x) * (b.x - a.x) + (place.y - a.y) * (b.y - a.y)) / length ** 2;
    const share = Math.min(1, Math.max(0, along));
    const spot = { x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share };
    const offset = apart(spot, place);
    if (offset < best.offset) best = { metres: before + length * share, spot, offset };
    before += length;
  }
  return best;
}

/** Where a car can start or stop for a place. Both directions of a two-way road count. */
function findStops({ arcs }: RoadNetwork, place: Spot): Stop[] {
  const found: (Stop & { offset: number })[] = [];
  let nearest = NEAR_ROAD_METRES;
  arcs.forEach((arc, index) => {
    const first = arc?.spots[0];
    // Too far away even if it came straight here. This skips nearly all roads.
    if (!arc || !first || apart(first, place) - arc.metres > nearest + OTHER_ROADS_METRES) return;
    const { metres, spot, offset } = closestOn(arc, place);
    if (offset > nearest + OTHER_ROADS_METRES) return;
    nearest = Math.min(nearest, offset);
    found.push({ arc: index, metres, spot, offset, seconds: offset / SLOW_MPS });
  });
  return found.filter((stop) => stop.offset <= nearest + OTHER_ROADS_METRES);
}

/** Smallest number first. */
function createQueue() {
  const heap: { cost: number; arc: number }[] = [];
  const costAt = (i: number) => heap[i]?.cost ?? Infinity;
  function swap(a: number, b: number) {
    const [first, second] = [heap[a], heap[b]];
    if (first && second) [heap[a], heap[b]] = [second, first];
  }
  return {
    add(cost: number, arc: number) {
      heap.push({ cost, arc });
      for (let i = heap.length - 1; i > 0; ) {
        const parent = (i - 1) >> 1;
        if (costAt(parent) <= costAt(i)) break;
        swap(i, parent);
        i = parent;
      }
    },
    take() {
      const first = heap[0];
      const last = heap.pop();
      if (first && last && heap.length > 0) {
        heap[0] = last;
        for (let i = 0; ; ) {
          const child = costAt(2 * i + 2) < costAt(2 * i + 1) ? 2 * i + 2 : 2 * i + 1;
          if (costAt(i) <= costAt(child)) break;
          swap(i, child);
          i = child;
        }
      }
      return first;
    },
  };
}

function turnSeconds(before: Arc, after: Arc): number {
  const [a, b] = before.spots.slice(-2);
  const [c, d] = after.spots;
  if (!a || !b || !c || !d) return 0;
  const angle = Math.abs(Math.atan2(d.y - c.y, d.x - c.x) - Math.atan2(b.y - a.y, b.x - a.x));
  const turn = Math.min(angle, 2 * Math.PI - angle);
  return turn > 2.6 ? U_TURN_SECONDS : turn > 1 ? TURN_SECONDS : 0;
}

/** The part of a road between two distances from its start. */
function cut({ spots }: Arc, start: Stop | undefined, end: Stop | undefined): Spot[] {
  let metres = 0;
  const inside = spots.filter((spot, i) => {
    metres += apart(spots[i - 1] ?? spot, spot);
    return (!start || metres > start.metres) && (!end || metres < end.metres);
  });
  return [...(start ? [start.spot] : []), ...inside, ...(end ? [end.spot] : [])];
}

/** The fastest way between two places, or undefined when one of them isn't near a road. */
export function findWay(network: RoadNetwork, from: Point, to: Point): Point[] | undefined {
  const [start, goal] = [toSpot(from), toSpot(to)];
  const starts = new Map(findStops(network, start).map((stop) => [stop.arc, stop]));
  const ends = new Map(findStops(network, goal).map((stop) => [stop.arc, stop]));
  const { arcs, leaving } = network;

  /** Seconds until the end of each arc. */
  const costs = new Float64Array(arcs.length).fill(Infinity);
  const previous = new Int32Array(arcs.length).fill(-1);
  const queue = createQueue();
  /** `after`: the arc before the last one. Missing when the whole way is on one road. */
  let best: { cost: number; end: Stop; after?: number } | undefined;

  function finish(cost: number, end: Stop, after?: number) {
    if (!best || cost < best.cost) best = { cost, end, after };
  }
  function reach(index: number, arc: Arc, cost: number, before: number) {
    if (cost >= (costs[index] ?? 0)) return;
    costs[index] = cost;
    previous[index] = before;
    const last = arc.spots.at(-1);
    queue.add(cost + (last ? apart(last, goal) / FASTEST_MPS : 0), index);
  }
  const secondsFor = (arc: Arc, metres: number) => (arc.metres === 0 ? 0 : (metres / arc.metres) * arc.seconds);

  for (const [index, stop] of starts) {
    const arc = arcs[index];
    if (!arc) continue;
    const end = ends.get(index);
    if (end && end.metres >= stop.metres) finish(stop.seconds + end.seconds + secondsFor(arc, end.metres - stop.metres), end);
    reach(index, arc, stop.seconds + secondsFor(arc, arc.metres - stop.metres), -1);
  }

  for (let next = queue.take(); next && (!best || next.cost < best.cost); next = queue.take()) {
    const arc = arcs[next.arc];
    const cost = costs[next.arc] ?? Infinity;
    const last = arc?.spots.at(-1);
    // An older entry of the same arc.
    if (!arc || !last || next.cost > cost + apart(last, goal) / FASTEST_MPS + 1e-6) continue;
    for (const index of leaving[arc.to] ?? []) {
      const after = arcs[index];
      if (!after) continue;
      const until = cost + turnSeconds(arc, after);
      const end = ends.get(index);
      if (end) finish(until + secondsFor(after, end.metres) + end.seconds, end, next.arc);
      reach(index, after, until + after.seconds, next.arc);
    }
  }
  if (!best) return undefined;

  const way: number[] = [];
  for (let index = best.after ?? -1; index >= 0; index = previous[index] ?? -1) way.unshift(index);
  const { end } = best;
  const first = starts.get(way[0] ?? end.arc);
  const parts = [...way, end.arc].map((index, i, all) => {
    const arc = arcs[index];
    return arc ? cut(arc, i === 0 ? first : undefined, i === all.length - 1 ? end : undefined) : [];
  });
  const points = parts.flat().map(toPoint);
  // Roads share their first and last point, and a place can be on the road.
  return [from, ...points, to]
    .map(({ lat, lng }) => ({ lat, lng }))
    .filter((point, i, all) => i === 0 || point.lat !== all[i - 1]?.lat || point.lng !== all[i - 1]?.lng);
}
