"use client";

import { useMemo, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { useTheme } from "../lib/use-theme";
import { CarIcon } from "./icons";
import { LiveMap, MAP_NOTE } from "./live-map";

export type MapPoint = { lat: number; lng: number };
export type MapMarker = MapPoint & {
  id: string;
  label: ReactNode;
  /** Default "place". */
  kind?: "place" | "pickup" | "drop";
};
export type MapCar = MapPoint & {
  label: ReactNode;
  /** Direction in degrees: 0 is north, 90 is east. */
  heading?: number;
  /** Faded, because this place is old. */
  isStale?: boolean;
};

const PIN = {
  place: "tone-primary",
  pickup: "tone-success",
  drop: "tone-danger",
} as const;

const PIN_SHAPE = "grid size-7 place-items-center rounded-full border-2 border-surface text-caption font-semibold shadow-card";

const CAR_PIN = "tone-accent grid place-items-center rounded-full border-2 border-surface shadow-card";

export type MapViewProps = {
  /** Read by screen readers, e.g. "Trip from Station to Airport". */
  label: string;
  markers: MapMarker[];
  /** Moves on the map each time its place changes. On a street map it follows the route. */
  car?: MapCar;
  /** Line on the map, start to end. */
  route?: MapPoint[];
  /** The route is a straight line, because the roads aren't known. It gets dashes and a note. */
  isRouteApproximate?: boolean;
  /** Address of a MapLibre style. It turns the drawing into a real map with streets. */
  styleUrl?: string;
  /** The same for the dark theme. Without it, the map looks the same in both themes. */
  darkStyleUrl?: string;
  /** Fills its box, without a frame, for `MapLayout`. The names lie on top of the map, and on phones only screen readers get them. */
  isFullSize?: boolean;
  /** For `isFullSize`: phones show the names below the map. Use it when the page doesn't name the places anywhere else. */
  hasNamesOnPhones?: boolean;
  /** Middle of the street map while `markers` is empty. Keep this object stable. */
  centre?: MapPoint;
  className?: string;
  classNames?: Partial<Record<"root" | "map" | "legend", string>>;
};

/** One list for every render, so the real map doesn't start again. */
const NO_ROUTE: MapPoint[] = [];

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

type MapDrawingProps = { markers: MapMarker[]; car?: MapCar; route: MapPoint[]; isRouteApproximate: boolean; className?: string };

/** A simple drawing of places and a route: no streets, and distances are not to scale. */
function MapDrawing({ markers, car, route, isRouteApproximate, className }: MapDrawingProps) {
  const project = createProjection([...markers, ...route, ...(car ? [car] : [])]);
  const carAt = car && project(car);
  const line = route.map(project).map(({ x, y }) => `${x},${y}`).join(" ");

  return (
    <div
      aria-hidden="true"
      className={cn("tone-sky fx-bg-grid relative aspect-video w-full overflow-hidden rounded-card border border-border [--fx-size:32px]", className)}
    >
      {line && (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
          <polyline
            points={line}
            fill="none"
            strokeWidth={4}
            strokeDasharray={isRouteApproximate ? "2 10" : undefined}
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
            className={cn(PIN_SHAPE, "absolute -translate-1/2", PIN[marker.kind ?? "place"])}
          >
            {i + 1}
          </span>
        );
      })}
      {car && carAt && (
        <span
          style={{ left: `${carAt.x}%`, top: `${carAt.y}%`, rotate: `${car.heading ?? 0}deg` }}
          // Slides to its next position instead of jumping.
          className={cn(CAR_PIN, "absolute z-1 size-7 -translate-1/2 transition-[left,top] duration-2000 ease-linear motion-reduce:transition-none", car.isStale && "opacity-60")}
        >
          <CarIcon />
        </span>
      )}
    </div>
  );
}

/** Places on a real map when `styleUrl` is set, or else on a simple drawing. The names are always listed below as text. */
export function MapView({
  label,
  markers,
  car,
  route = NO_ROUTE,
  isRouteApproximate = false,
  styleUrl,
  darkStyleUrl,
  isFullSize = false,
  hasNamesOnPhones = false,
  centre,
  className,
  classNames = {},
}: MapViewProps) {
  const theme = useTheme();
  const shape = cn(isFullSize && "aspect-auto h-full", classNames.map);
  const drawing = <MapDrawing markers={markers} car={car} route={route} isRouteApproximate={isRouteApproximate} className={cn(isFullSize && "rounded-none border-0", shape)} />;
  const content = useMemo(
    () => ({
      pins: markers.map(({ id, lat, lng, kind }, i) => ({ id, lat, lng, text: String(i + 1), className: cn(PIN_SHAPE, PIN[kind ?? "place"]) })),
      route,
      isRouteApproximate,
      centre,
    }),
    [markers, route, isRouteApproximate, centre],
  );

  return (
    <figure aria-label={label} className={cn("m-0 flex min-w-0 flex-col gap-3", isFullSize && "relative h-full", className, classNames.root)}>
      {styleUrl ? (
        <LiveMap
          label={label}
          styleUrl={(theme === "dark" && darkStyleUrl) || styleUrl}
          isFullSize={isFullSize}
          content={content}
          car={car}
          carPin={
            <span className={cn(CAR_PIN, "size-9", car?.isStale && "opacity-60")}>
              <CarIcon className="size-5" />
            </span>
          }
          className={cn("aspect-video", shape)}
          fallback={drawing}
        />
      ) : (
        drawing
      )}
      <figcaption 
        className={cn(
          isFullSize && "pointer-events-none absolute top-3 right-16 left-3 z-1 flex flex-col items-start gap-2",
          hasNamesOnPhones && "max-lg:static max-lg:px-gutter",
        )}
      >
        <ol
          className={cn(
            "flex flex-wrap gap-x-4 gap-y-2 text-small",
            isFullSize && [hasNamesOnPhones ? "max-lg:border-0 max-lg:bg-transparent max-lg:p-0 max-lg:shadow-none" : "max-lg:sr-only", markers.length === 0 && !car ? "hidden" : MAP_NOTE],
            classNames.legend,
          )}
        >
          {markers.map((marker, i) => (
            <li key={marker.id} className="flex min-w-0 items-center gap-2">
              <span aria-hidden="true" className={cn("grid size-5 shrink-0 place-items-center rounded-full text-caption font-semibold", PIN[marker.kind ?? "place"])}>
                {i + 1}
              </span>
              <span className="min-w-0">{marker.label}</span>
            </li>
          ))}
          {car && (
            <li className="flex min-w-0 items-center gap-2">
              <span aria-hidden="true" className={cn(CAR_PIN, "size-5 shrink-0 border-0 shadow-none")}>
                <CarIcon className="size-3.5" />
              </span>
              <span className="min-w-0">{car.label}</span>
            </li>
          )}
        </ol>
        {isRouteApproximate && <p className={cn("text-small", isFullSize ? MAP_NOTE : "mt-2 text-muted-foreground")}>Approximate route: the line doesn&apos;t follow the roads.</p>}
      </figcaption>
    </figure>
  );
}
