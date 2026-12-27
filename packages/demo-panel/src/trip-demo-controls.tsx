"use client";

import { useSyncExternalStore } from "react";
import { demoControls, type DemoControls, type DemoSnapshot } from "@car-rentals/mock-backend";
import { Button, Card, Switch, toast } from "@car-rentals/ui";
import { IS_DEMO } from "./demo-mode";

type TripDemoControlsProps = { bookingId: string };

/** Plays one cab trip, next to its map. Shows nothing when there is nothing to play. */
export function EnabledTripDemoControls({ bookingId, controls }: TripDemoControlsProps & { controls: DemoControls }) {
  // The server has no browser storage, so there is no snapshot there.
  const snapshot = useSyncExternalStore<DemoSnapshot | undefined>(controls.subscribe, controls.getSnapshot, () => undefined);
  const trip = snapshot?.trips.find((t) => t.id === bookingId);
  if (!trip) return null;

  const { canPlay, isStarted, isPaused, isFast, hasSignal, canRestart } = trip;
  const isPlaying = isStarted && !isPaused;

  function restart() {
    try {
      controls.restartTrip(bookingId);
      toast.success("The trip begins again");
    } catch {
      toast.error("This trip can't start again");
    }
  }

  return (
    <Card as="section" aria-label="Demo trip" className="gap-4 border-dashed">
      <p className="text-small text-muted-foreground">Demo: play this sample trip. The driver isn&apos;t real.</p>
      <div className="flex flex-wrap gap-3">
        <Button size="sm" disabled={!canPlay} onClick={() => (isPlaying ? controls.pauseTrip(bookingId) : controls.playTrip(bookingId))}>
          {isPlaying ? "Pause" : isStarted ? "Continue" : "Start"}
        </Button>
        <Button size="sm" variant="outline" disabled={!canRestart} onClick={restart}>
          Restart trip
        </Button>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <Switch size="sm" label="5 times as fast" disabled={!canPlay} checked={isFast} onChange={(e) => controls.setTripSpeed(bookingId, e.target.checked)} />
        <Switch size="sm" label="Lose the signal" disabled={!canPlay} checked={!hasSignal} onChange={(e) => controls.setTripSignal(bookingId, !e.target.checked)} />
      </div>
    </Card>
  );
}

/** Shows nothing unless NEXT_PUBLIC_DEMO_MODE is "true". */
export function TripDemoControls({ bookingId }: TripDemoControlsProps) {
  return IS_DEMO ? <EnabledTripDemoControls bookingId={bookingId} controls={demoControls} /> : null;
}
