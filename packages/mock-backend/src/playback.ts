import type { Booking } from "@car-rentals/contracts";
import type { Database, TripPlayback } from "./database";

// Trip time: how long the current part of a trip has been going on. The place of the car is worked out from it,
// so a reload never starts the trip again. The demo controls can stop it or make it faster.

/** The demo is faster than real life. Without "Start", every drive takes this long, and the car then waits. */
const DRIVE_MS = 45_000;
const AUTOMATIC_DRIVE_MS = { DRIVER_ASSIGNED: 30_000, IN_PROGRESS: 120_000 };
/** The car stands at its end for a moment, so people see that it is there. */
const STOP_MS = 4000;
/** The driver waits for the customer and the start code. */
const WAIT_MS = 8000;

export const findPlayback = (db: Database, bookingId: string) => db.tripPlaybacks.find((p) => p.bookingId === bookingId);

const isOnTheRoad = ({ state }: Booking) => state === "DRIVER_ASSIGNED" || state === "IN_PROGRESS";

/** The demo can play a cab trip while there is a driver. */
export const isPlayable = (booking: Booking) => booking.mode === "CAB" && (isOnTheRoad(booking) || booking.state === "DRIVER_ARRIVED");

function driveMs({ state }: Booking, playback?: TripPlayback): number {
  return playback?.isAutomatic && (state === "DRIVER_ASSIGNED" || state === "IN_PROGRESS") ? AUTOMATIC_DRIVE_MS[state] : DRIVE_MS;
}

const rate = ({ isPaused, speed }: TripPlayback) => (isPaused ? 0 : speed);

/** `startMs`: when this part of the trip began. */
function elapsedMs(startMs: number, playback: TripPlayback | undefined, now: Date): number {
  if (!playback) return Math.max(0, now.getTime() - startMs);
  const sinceMs = Date.parse(playback.since);
  // Someone moved the trip to its next state after the last change here, so its time begins again.
  const before = startMs > sinceMs ? 0 : playback.elapsedMs;
  return before + Math.max(0, now.getTime() - Math.max(startMs, sinceMs)) * rate(playback);
}

export const stateSince = ({ timeline, createdAt }: Booking) => Date.parse(timeline.at(-1)?.at ?? createdAt);

/** How much of the current drive is done, in drives. It is above 1 when the car has been there for a while. */
export function drivesDone(booking: Booking, playback: TripPlayback | undefined, now: Date, startMs = stateSince(booking)): number {
  return elapsedMs(startMs, playback, now) / driveMs(booking, playback);
}

/** When an automatic trip goes to its next state. undefined when it doesn't. */
export function movesOnAt(booking: Booking, playback: TripPlayback): Date | undefined {
  if (!playback.isAutomatic || playback.isPaused || !isPlayable(booking)) return undefined;
  const length = isOnTheRoad(booking) ? driveMs(booking, playback) + STOP_MS : WAIT_MS;
  const from = new Date(Math.max(stateSince(booking), Date.parse(playback.since)));
  const left = Math.max(0, length - elapsedMs(stateSince(booking), playback, from));
  return new Date(from.getTime() + left / rate(playback));
}

/** Changes how a trip is played. The car stays where it is. */
export function changePlayback(db: Database, booking: Booking, change: Partial<Omit<TripPlayback, "bookingId" | "elapsedMs" | "since">>, now: Date) {
  const current = findPlayback(db, booking.id);
  const next: TripPlayback = {
    bookingId: booking.id,
    isAutomatic: false,
    isPaused: false,
    speed: 1,
    ...current,
    ...change,
    since: now.toISOString(),
    elapsedMs: 0,
  };
  next.elapsedMs = Math.min(1, drivesDone(booking, current, now)) * driveMs(booking, next);
  db.tripPlaybacks = [...db.tripPlaybacks.filter((p) => p !== current), next];
}

export const removePlayback = (db: Database, bookingId: string) => void (db.tripPlaybacks = db.tripPlaybacks.filter((p) => p.bookingId !== bookingId));
