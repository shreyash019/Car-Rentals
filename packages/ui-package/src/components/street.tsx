"use client";

import { useId, useState } from "react";
import { cn } from "../lib/cn";
import type { Light } from "../lib/traffic";
import { useOnScreen } from "../lib/use-on-screen";
import { useTraffic } from "../lib/use-traffic";
import { Button } from "./button";
import { CarIllustration, type CarType } from "./car-illustration";
import { PauseIcon, PlayIcon } from "./icons";

/** x, width and height of the houses. The row repeats every 960 units. */
const FAR: [number, number, number][] = [[0, 70, 120], [82, 54, 168], [150, 80, 104], [246, 60, 190], [318, 88, 130], [420, 52, 176], [486, 90, 112], [592, 58, 200], [664, 76, 140], [754, 56, 182], [824, 84, 118], [916, 40, 150]];
const NEAR: [number, number, number][] = [[24, 84, 74], [140, 66, 104], [232, 92, 62], [356, 70, 96], [452, 88, 70], [566, 74, 110], [676, 94, 66], [792, 68, 100], [876, 72, 78]];
const ROW_WIDTH = 960;
/** Rows to the left and right of the middle one. Enough for a low street on a very wide screen. */
const ROWS = [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5];
const GROUND = 240;

/** Houses along a street, over the whole width of the box. "low": all of every house, however wide the box is. "tall": larger houses for a high box. */
export function Skyline({ size }: { size: "low" | "tall" }) {
  const rowId = useId();
  return (
    <svg viewBox="0 0 960 240" preserveAspectRatio={size === "low" ? "xMidYMax meet" : "xMidYMax slice"} fill="none" aria-hidden="true" focusable="false" className="size-full overflow-visible">
      <g id={rowId}>
          {FAR.map(([x, width, height]) => (
            <rect key={x} x={x} y={GROUND - height} width={width} height={height} rx="3" fill="var(--scene-far)" />
          ))}
          {NEAR.map(([x, width, height]) => (
            <g key={x}>
              <rect x={x} y={GROUND - height} width={width} height={height} rx="3" fill="var(--scene-near)" />
              <path d={`M${x + 14} ${GROUND - height + 14}V${GROUND - 10}M${x + width - 14} ${GROUND - height + 14}V${GROUND - 10}`} stroke="var(--sky)" strokeWidth="7" strokeDasharray="8 8" opacity="0.6" />
            </g>
          ))}
      </g>
      {ROWS.map((row) => (
        <use key={row} href={`#${rowId}`} x={row * ROW_WIDTH} />
      ))}
    </svg>
  );
}

/** A road over the whole width, with a dashed line. */
export function Road({ className }: { className?: string }) {
  return (
    <svg width="100%" aria-hidden="true" focusable="false" className={cn("block h-10", className)}>
      <rect width="100%" height="100%" fill="var(--scene-road)" />
      <line x1="0" x2="100%" y1="72%" y2="72%" stroke="var(--gray-0)" strokeWidth="3" strokeDasharray="28 22" opacity="0.5" />
    </svg>
  );
}

/** Where the cars stand before they start, and stay with less motion. From right to left. The last ones wait outside the picture. */
const FLEET: { id: string; type: CarType; place: string }[] = [
  { id: "a", type: "SUV", place: "left-[76%] max-sm:left-[58%]" },
  { id: "b", type: "SEDAN", place: "left-[53%] max-sm:left-[8%]" },
  { id: "c", type: "PREMIUM", place: "left-[30%] max-sm:-left-36" },
  { id: "d", type: "HATCHBACK", place: "left-[7%] max-sm:-left-72" },
  { id: "e", type: "SUV", place: "-left-44 max-sm:-left-108" },
  { id: "f", type: "SEDAN", place: "-left-88 max-sm:-left-144" },
];
const LAMPS: { light: Light; color: string }[] = [
  { light: "red", color: "bg-danger" },
  { light: "yellow", color: "bg-warning" },
  { light: "green", color: "bg-success" },
];

/** Stands at the stop line, behind the cars. */
function TrafficLight({ light }: { light: Light }) {
  return (
    <div data-light={light} className="absolute bottom-10 left-[70%] flex -translate-x-1/2 flex-col items-center">
      <div className="flex flex-col gap-1 rounded-control border border-foreground/40 bg-background p-1">
        {LAMPS.map((lamp) => (
          <span key={lamp.light} className={cn("size-4 rounded-full transition-opacity duration-200", lamp.color, lamp.light !== light && "opacity-20")} />
        ))}
      </div>
      <span className="h-7 w-1 bg-foreground/50" />
    </div>
  );
}

/**
 * A street over the whole width, for the end of a page. Rental cars drive by, wait at the red light, and go on when it is green.
 * It moves only while it is on the screen. People can stop it with a button, as WCAG 2.2.2 asks. With less motion the cars stand still.
 */
export function FleetStreet({ className }: { className?: string }) {
  const { ref, isOnScreen } = useOnScreen<HTMLDivElement>();
  const [isPaused, setIsPaused] = useState(false);
  const light = useTraffic(ref, isOnScreen && !isPaused);
  return (
    <div ref={ref} className={cn("relative h-36 overflow-hidden sm:h-44", className)}>
      <div aria-hidden="true">
        <div className="absolute inset-x-0 top-0 bottom-10">
          <Skyline size="low" />
        </div>
        <Road className="absolute inset-x-0 bottom-0" />
        <span data-stop-line="" className="absolute bottom-0 left-[70%] h-10 w-1.5 bg-foreground/60" />
        <TrafficLight light={light} />
        {FLEET.map(({ id, type, place }) => (
          <div key={id} data-traffic-car="" className={cn("absolute bottom-3 w-28 sm:w-36", place)}>
            <CarIllustration type={type} />
          </div>
        ))}
      </div>
      <Button variant="ghost" size="icon" aria-label={isPaused ? "Let the cars drive" : "Stop the cars"} onClick={() => setIsPaused(!isPaused)} className="tone-surface absolute end-2 top-2 motion-reduce:hidden">
        {isPaused ? <PlayIcon /> : <PauseIcon />}
      </Button>
    </div>
  );
}
