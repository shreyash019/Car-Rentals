import { useEffect, useRef, useState, type RefObject } from "react";
import { driveOn, toLight, type Light, type TrafficCar } from "./traffic";

/** Radius of a wheel as part of the width of the car. */
const WHEEL = 0.06;
/** After a pause the browser may report a long time. The cars must not jump. */
const LONGEST_FRAME = 0.05;

/** Moves every `[data-traffic-car]` in the box up to the `[data-stop-line]`. Returns the color of the traffic light. */
export function useTraffic(boxRef: RefObject<HTMLElement | null>, isRunning: boolean): Light {
  const [light, setLight] = useState<Light>("green");
  /** Kept while the street stands still, so everything goes on from where it was. */
  const memory = useRef<{ seconds: number; cars: TrafficCar[] }>({ seconds: 0, cars: [] });

  useEffect(() => {
    const box = boxRef.current;
    const line = box?.querySelector<HTMLElement>("[data-stop-line]");
    if (!isRunning || !box || !line || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches !== false) return;
    const state = memory.current;
    const drawings = [...box.querySelectorAll<HTMLElement>("[data-traffic-car]")].map((element) => ({
      element,
      wheels: element.querySelectorAll<SVGGElement>("[data-car-wheel]"),
      /** Its place without any movement. */
      home: 0,
    }));
    let street = { stopLine: 0, width: 0 };
    let frame = 0;
    let before: number | undefined;

    function measure() {
      street = { stopLine: line!.offsetLeft, width: box!.offsetWidth };
      state.cars = drawings.map((drawing, i) => {
        drawing.home = drawing.element.offsetLeft;
        const known = state.cars.at(i);
        return { x: known?.x ?? drawing.home, speed: known?.speed ?? 0, width: drawing.element.offsetWidth };
      });
    }
    function draw(now: number) {
      const seconds = Math.min(LONGEST_FRAME, (now - (before ?? now)) / 1000);
      before = now;
      state.seconds += seconds;
      const color = toLight(state.seconds);
      setLight(color);
      state.cars = driveOn(state.cars, { ...street, light: color }, seconds);
      state.cars.forEach(({ x, width }, i) => {
        const drawing = drawings[i];
        if (!drawing) return;
        const way = x - drawing.home;
        drawing.element.style.transform = `translateX(${way}px)`;
        const turn = (way / (width * WHEEL)) * (180 / Math.PI);
        drawing.wheels.forEach((wheel) => (wheel.style.transform = `rotate(${turn}deg)`));
      });
      frame = requestAnimationFrame(draw);
    }

    measure();
    frame = requestAnimationFrame(draw);
    window.addEventListener("resize", measure);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
    };
  }, [boxRef, isRunning]);

  return light;
}
