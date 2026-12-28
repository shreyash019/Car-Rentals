/** Part of each leg in which the car drives. In the rest it stands at the stop, so people can read. */
const DRIVING = 0.65;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Where the car is. `progress` goes from 0 to 1, and `places` holds the start and then every stop, in pixels. */
export function toCarPlace(progress: number, places: number[]) {
  const legs = places.length - 1;
  const done = clamp(progress) * legs;
  const leg = Math.min(Math.floor(done), legs - 1);
  const part = clamp((done - leg) / DRIVING);
  // Slow at both ends, like a car.
  const eased = part * part * (3 - 2 * part);
  const from = places[leg] ?? 0;
  const to = places[leg + 1] ?? from;
  return { x: from + (to - from) * eased, reached: part === 1 ? leg + 1 : leg };
}
