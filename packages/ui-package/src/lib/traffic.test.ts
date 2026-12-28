import { describe, expect, it } from "vitest";
import { driveOn, toLight, type Light, type TrafficCar } from "./traffic";

const FRAME = 1 / 60;
const street = { stopLine: 900, width: 1280 };
const fleet = (): TrafficCar[] => [970, 680, 380, 90, -180, -350].map((x) => ({ x, width: 144, speed: 0 }));
const front = (car: TrafficCar) => car.x + car.width;

/** Drives for some seconds and shows every frame to `look`. */
function drive(cars: TrafficCar[], light: Light | "changes", seconds: number, look: (now: TrafficCar[], before: TrafficCar[], light: Light) => void = () => {}) {
  for (let time = 0; time < seconds; time += FRAME) {
    const color = light === "changes" ? toLight(time) : light;
    const now = driveOn(cars, { ...street, light: color }, FRAME);
    look(now, cars, color);
    cars = now;
  }
  return cars;
}

describe("the traffic light", () => {
  it("goes from green to yellow to red, and starts again", () => {
    expect([0, 6.9, 7.1, 8.3, 12.1, 12.3].map(toLight)).toEqual(["green", "green", "yellow", "red", "red", "green"]);
  });
});

describe("the cars", () => {
  it("wait at the red light, one behind the other", () => {
    const waiting = drive(fleet(), "red", 25).sort((a, b) => b.x - a.x);
    expect(waiting.every((car) => car.speed < 1)).toBe(true);
    expect(front(waiting[0]!)).toBeCloseTo(900, 0);
    waiting.slice(1).forEach((car, i) => expect(waiting[i]!.x - front(car)).toBeCloseTo(16, 0));
  });

  it("go on when it is green", () => {
    const waiting = drive(fleet(), "red", 25);
    const xs = waiting.map((car) => car.x);
    drive(waiting, "green", 1).forEach((car, i) => expect(car.x).toBeGreaterThanOrEqual(xs[i]!));
    expect(Math.max(...drive(waiting, "green", 2).map(front))).toBeGreaterThan(950);
  });

  it("never touch, never drive backwards and never pass a red light, for five minutes", () => {
    let rounds = 0;
    drive(fleet(), "changes", 300, (now, before, light) => {
      const order = [...now].sort((a, b) => b.x - a.x);
      order.slice(1).forEach((car, i) => expect(order[i]!.x - front(car)).toBeGreaterThan(0));
      now.forEach((car, i) => {
        const old = before[i]!;
        const cameBack = car.x < 0 && old.x > 1000;
        if (cameBack) rounds += 1;
        else expect(car.x).toBeGreaterThanOrEqual(old.x);
        if (light === "red") expect(front(old) <= 900 && front(car) > 901).toBe(false);
      });
    });
    expect(rounds).toBeGreaterThan(20);
  });
});
