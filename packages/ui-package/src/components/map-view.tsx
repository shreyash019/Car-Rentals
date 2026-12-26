import type { ReactNode } from "react";
import { cn } from "../lib/cn";

export type MapPoint = { lat: number; lng: number };
export type MapMarker = MapPoint & {
  id: string;
  label: ReactNode;
  /** Default "place". */
  kind?: "place" | "pickup" | "drop" | "car";
};

const PIN = {
  place: "tone-primary",
  pickup: "tone-success",
  drop: "tone-danger",
  car: "tone-accent",
} as const;

export type MapViewProps = {
  /** Read by screen readers, e.g. "Trip from Station to Airport". */
  label: string;
  markers: MapMarker[];
  /** Line on the map, start to end. */
  route?: MapPoint[];
  className?: string;
  classNames?: Partial<Record<"root" | "map" | "legend", string>>;
};

/** Keeps pins away from the edges, in percent. */
const EDGE = 12;

/** Turns places into percent positions that fill the box. */
function createProjection(points: MapPoint[]) {
  const scale = (values: number[]) => {
    const min = Math.min(...values);
    const size = Math.max(...values) - min;
    return (value: number) => (size === 0 ? 50 : EDGE + ((value - min) / size) * (100 - 2 * EDGE));
  };
  const x = scale(points.map((p) => p.lng));
  const y = scale(points.map((p) => p.lat));
  // North is up, so a higher latitude is closer to the top.
  return (p: MapPoint) => ({ x: x(p.lng), y: 100 - y(p.lat) });
}

/** A simple drawing of places and a route. It is not a real map: no streets, and distances are not to scale. */
export function MapView({ label, markers, route = [], className, classNames = {} }: MapViewProps) {
  const project = createProjection([...markers, ...route]);
  const line = route.map(project).map(({ x, y }) => `${x},${y}`).join(" ");

  return (
    <figure aria-label={label} className={cn("m-0 flex min-w-0 flex-col gap-3", className, classNames.root)}>
      <div
        aria-hidden="true"
        className={cn("tone-sky fx-bg-grid relative aspect-video w-full overflow-hidden rounded-card border border-border [--fx-size:32px]", classNames.map)}
      >
        {line && (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
            <polyline
              points={line}
              fill="none"
              strokeWidth={4}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              className="stroke-primary"
            />
          </svg>
        )}
        {markers.map((marker, i) => {
          const { x, y } = project(marker);
          return (
            <span
              key={marker.id}
              style={{ left: `${x}%`, top: `${y}%` }}
              className={cn(
                "absolute grid size-7 -translate-1/2 place-items-center rounded-full border-2 border-surface text-caption font-semibold shadow-card",
                PIN[marker.kind ?? "place"],
                // Slides to its next position instead of jumping.
                marker.kind === "car" && "z-1 transition-[left,top] duration-2000 ease-linear motion-reduce:transition-none",
              )}
            >
              {i + 1}
            </span>
          );
        })}
      </div>
      <figcaption>
        <ol className={cn("flex flex-wrap gap-x-4 gap-y-2 text-small", classNames.legend)}>
          {markers.map((marker, i) => (
            <li key={marker.id} className="flex min-w-0 items-center gap-2">
              <span aria-hidden="true" className={cn("grid size-5 shrink-0 place-items-center rounded-full text-caption font-semibold", PIN[marker.kind ?? "place"])}>
                {i + 1}
              </span>
              <span className="min-w-0">{marker.label}</span>
            </li>
          ))}
        </ol>
      </figcaption>
    </figure>
  );
}
