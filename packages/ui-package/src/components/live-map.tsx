"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "../lib/cn";
import type { CarPlace, MapContent, MapEngine } from "../lib/map-engine";
import { Button } from "./button";
import { Skeleton } from "./skeleton";

/** Then the drawing is more useful than a longer wait. */
const GIVE_UP_MS = 15_000;

/** Small and in the colours of the theme, on top of the styles of MapLibre. */
const CREDIT =
  "[&_.maplibregl-ctrl-attrib]:bg-surface! [&_.maplibregl-ctrl-attrib]:text-caption! [&_.maplibregl-ctrl-attrib]:text-surface-foreground! [&_.maplibregl-ctrl-attrib_a]:text-surface-foreground!";

/** "Use two fingers to move the map": normal text, not a size of its own. */
const GESTURE_TEXT = "[&_.maplibregl-cooperative-gesture-screen]:text-body!";

/** Its buttons are white pictures, so the dark theme turns them around. */
const BUTTONS = "in-data-[theme=dark]:[&_.maplibregl-ctrl-group]:invert";

/** A page can lift what is at the bottom of a full-size map with --map-bottom, when that part starts below the screen. */
const CREDIT_BOTTOM = "lg:[&_.maplibregl-ctrl-bottom-right]:bottom-(--map-bottom,0px)!";

/** The frame would cut off the outline of the map inside it, so it shows the outline itself. */
const FRAME_FOCUS = "has-[canvas:focus-visible]:outline-2 has-[canvas:focus-visible]:outline-offset-2 has-[canvas:focus-visible]:outline-ring";

/** Text on top of a full-size map. */
export const MAP_NOTE = "rounded-control border border-border bg-surface px-3 py-2 text-surface-foreground shadow-card";

type LiveMapProps = {
  label: string;
  styleUrl: string;
  /** Keep this object stable. A new one moves the map back to its places. */
  content: MapContent;
  car?: CarPlace;
  /** Picture of the car, pointing up. */
  carPin: ReactNode;
  /** Fills its box, without a frame. */
  isFullSize?: boolean;
  className?: string;
  /** Shown when the map can't load. */
  fallback: ReactNode;
};

/** A real map with streets. Used by `MapView`, and not exported. */
export function LiveMap({ label, styleUrl, content, car, carPin, isFullSize = false, className, fallback }: LiveMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [engine, setEngine] = useState<MapEngine>();
  /** A person moved the map, so the car may be out of sight. */
  const [isMoved, setIsMoved] = useState(false);
  const [status, setStatus] = useState<"LOADING" | "READY" | "FAILED">("LOADING");

  useEffect(() => {
    let isActive = true;
    let created: MapEngine | undefined;

    function stop() {
      isActive = false;
      clearTimeout(timer);
      created?.destroy();
      created = undefined;
      setEngine(undefined);
    }
    function fail() {
      if (!isActive) return;
      stop();
      setStatus("FAILED");
    }
    function finish() {
      if (!isActive) return;
      clearTimeout(timer);
      setStatus("READY");
    }

    const timer = setTimeout(fail, GIVE_UP_MS);
    import("../lib/map-engine")
      .then(({ createMapEngine }) => {
        const container = containerRef.current;
        if (!isActive || !container) return;
        created = createMapEngine({ container, styleUrl, onReady: finish, onFail: fail, onUserMove: () => setIsMoved(true) });
        setEngine(created);
      })
      .catch(fail);

    return () => {
      stop();
      setStatus("LOADING");
      setIsMoved(false);
    };
  }, [styleUrl]);

  useEffect(() => engine?.setLabel(label), [engine, label]);
  useEffect(() => engine?.show(content), [engine, content]);
  const { lat, lng, heading } = car ?? {};
  useEffect(() => engine?.moveCar(lat === undefined || lng === undefined ? undefined : { lat, lng, heading }), [engine, lat, lng, heading]);

  if (status === "FAILED") {
    return (
      <div className={cn("flex flex-col gap-3", isFullSize && "h-full min-h-0 gap-0")}>
        {fallback}
        <p role="status" className={cn("text-small text-muted-foreground", isFullSize && "shrink-0 border-y border-border px-gutter py-2 lg:pb-[calc(var(--map-bottom,0px)+0.5rem)]")}>
          The map couldn&apos;t load. This is a simple drawing, not to scale.
        </p>
      </div>
    );
  }
  return (
    <div className={cn("relative isolate w-full overflow-hidden", FRAME_FOCUS, isFullSize ? "h-full has-[canvas:focus-visible]:-outline-offset-2" : "rounded-card border border-border", className)}>
      {/* Hidden until it is ready, so nobody can focus an empty map. */}
      <div className={cn("size-full", CREDIT, GESTURE_TEXT, BUTTONS, isFullSize && CREDIT_BOTTOM, status === "LOADING" && "invisible")}>
        {/* MapLibre adds its own classes here. The className must never change, or React removes them. */}
        <div ref={containerRef} className="size-full" />
      </div>
      {engine && createPortal(carPin, engine.carElement)}
      {engine && car && isMoved && status === "READY" && (
        <Button
          variant="secondary"
          size="sm"
          className={cn("absolute left-3 shadow-card", isFullSize ? "bottom-10 lg:bottom-[calc(var(--map-bottom,0px)+2.5rem)]" : "top-3")}
          onClick={() => {
            engine.centreOnCar();
            setIsMoved(false);
          }}
        >
          Centre on car
        </Button>
      )}
      {status === "LOADING" && <Skeleton className="absolute inset-0 h-full rounded-none" />}
    </div>
  );
}
