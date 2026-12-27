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

/** The frame would cut off the outline of the map inside it, so it shows the outline itself. */
const FRAME_FOCUS = "has-[canvas:focus-visible]:outline-2 has-[canvas:focus-visible]:outline-offset-2 has-[canvas:focus-visible]:outline-ring";

type LiveMapProps = {
  label: string;
  styleUrl: string;
  /** Keep this object stable. A new one moves the map back to its places. */
  content: MapContent;
  car?: CarPlace;
  /** Picture of the car, pointing up. */
  carPin: ReactNode;
  className?: string;
  /** Shown when the map can't load. */
  fallback: ReactNode;
};

/** A real map with streets. Used by `MapView`, and not exported. */
export function LiveMap({ label, styleUrl, content, car, carPin, className, fallback }: LiveMapProps) {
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
        created = createMapEngine({ container, styleUrl, label, onReady: finish, onFail: fail, onUserMove: () => setIsMoved(true) });
        setEngine(created);
      })
      .catch(fail);

    return () => {
      stop();
      setStatus("LOADING");
      setIsMoved(false);
    };
  }, [styleUrl, label]);

  useEffect(() => engine?.show(content), [engine, content]);
  const { lat, lng, heading } = car ?? {};
  useEffect(() => engine?.moveCar(lat === undefined || lng === undefined ? undefined : { lat, lng, heading }), [engine, lat, lng, heading]);

  if (status === "FAILED") {
    return (
      <>
        {fallback}
        <p role="status" className="text-small text-muted-foreground">
          The map couldn&apos;t load. This is a simple drawing, not to scale.
        </p>
      </>
    );
  }
  return (
    <div className={cn("relative isolate w-full overflow-hidden rounded-card border border-border", FRAME_FOCUS, className)}>
      {/* Hidden until it is ready, so nobody can focus an empty map. */}
      <div className={cn("size-full", CREDIT, status === "LOADING" && "invisible")}>
        {/* MapLibre adds its own classes here. The className must never change, or React removes them. */}
        <div ref={containerRef} className="size-full" />
      </div>
      {engine && createPortal(carPin, engine.carElement)}
      {engine && car && isMoved && status === "READY" && (
        <Button
          variant="secondary"
          size="sm"
          className="absolute top-3 left-3 shadow-card"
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
