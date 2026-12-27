import { useEffect, useState } from "react";
import type { CarPositionView } from "@car-rentals/core";
import { services } from "@/lib/services";

const CHECK_AGE_MS = 1000;

/** The newest position of the car while `isOn`. An old or repeated one is ignored. */
export function useTripTracking(bookingId: string, isOn: boolean) {
  const [position, setPosition] = useState<CarPositionView>();
  const [lastSeen, setLastSeen] = useState<string>();
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    if (!isOn) return;
    let latest: CarPositionView | undefined;
    const checkAge = () => setLastSeen(latest && services.trips.getLastSeen(latest));

    const stop = services.trips.follow(
      bookingId,
      (next) => {
        if (latest && next.sequence <= latest.sequence) return;
        latest = next;
        setPosition(next);
        setHasFailed(false);
        checkAge();
      },
      () => setHasFailed(true),
    );
    const timer = setInterval(checkAge, CHECK_AGE_MS);

    return () => {
      stop();
      clearInterval(timer);
      setPosition(undefined);
      setLastSeen(undefined);
      setHasFailed(false);
    };
  }, [bookingId, isOn]);

  // A failed connection matters only when there is nothing newer to show.
  return { position, lastSeen, isLost: lastSeen !== undefined || (hasFailed && !position) };
}
