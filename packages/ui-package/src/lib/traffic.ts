export type Light = "green" | "yellow" | "red";

/** One round of the traffic light. */
const ROUND: { light: Light; seconds: number }[] = [
  { light: "green", seconds: 7 },
  { light: "yellow", seconds: 1.2 },
  { light: "red", seconds: 4 },
];
const ROUND_SECONDS = ROUND.reduce((sum, { seconds }) => sum + seconds, 0);

/** The light after this many seconds. */
export function toLight(seconds: number): Light {
  let rest = seconds % ROUND_SECONDS;
  for (const { light, seconds: length } of ROUND) {
    if (rest < length) return light;
    rest -= length;
  }
  return "green";
}

/** `x` is the back of the car. Everything is in pixels and seconds, and the cars drive to the right. */
export type TrafficCar = { x: number; width: number; speed: number };
export type Street = { light: Light; stopLine: number; width: number };

const SPEED_UP = 90;
const BRAKE = 160;
/** Between two cars that wait. */
const GAP = 16;
/** Slower cars can always stop at once. */
const CRAWL = 60;

/** A little faster on wide screens, or a car would need half a minute to cross them. */
const toTopSpeed = (width: number) => 90 + width * 0.06;

/** Free road in front of a car: up to the next car, or to the stop line when the light isn't green. */
function toRoom(car: TrafficCar, cars: TrafficCar[], { light, stopLine }: Street) {
  const front = car.x + car.width;
  const ahead = Math.min(...cars.filter((other) => other !== car && other.x > car.x).map((other) => other.x - GAP));
  const toLine = stopLine - front;
  // Someone too close to brake drives on, like on a real street.
  const canStop = car.speed < CRAWL || toLine >= car.speed ** 2 / (3 * BRAKE);
  const mustStop = light !== "green" && toLine > -1 && canStop;
  return Math.max(0, Math.min(ahead - front, mustStop ? toLine : Infinity));
}

/** All cars, a moment later. Who leaves on the right comes back on the left, behind the last car. */
export function driveOn(cars: TrafficCar[], street: Street, seconds: number): TrafficCar[] {
  const moved = cars.map((car) => {
    const room = toRoom(car, cars, street);
    const speed = Math.min(toTopSpeed(street.width), car.speed + SPEED_UP * seconds, Math.sqrt(2 * BRAKE * room));
    return { ...car, speed, x: car.x + Math.min(speed * seconds, room) };
  });
  for (const car of moved) {
    if (car.x <= street.width) continue;
    const last = Math.min(...moved.filter((other) => other !== car).map((other) => other.x));
    car.x = Math.min(0, last - GAP) - car.width;
  }
  return moved;
}
