import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { BOOKING_STATE_VIEWS, ROLE_LABELS } from "@car-rentals/core";
import type { DemoControls, DemoSettings, DemoSnapshot } from "@car-rentals/mock-backend";
import { toast } from "@car-rentals/ui";

export const PAYMENT_OPTIONS: { value: DemoSettings["paymentResult"]; label: string }[] = [
  { value: "SUCCESS", label: "Succeeds" },
  { value: "FAILURE", label: "Fails" },
  { value: "UNCLEAR", label: "Stays unclear" },
];

/** The samples in the mock backend use the same 50 minutes and 10 km. */
export const TRIP_END_OPTIONS: { value: DemoSettings["tripEnd"]; label: string }[] = [
  { value: "ON_TIME", label: "As booked" },
  { value: "EARLY", label: "50 minutes early, 10 km less" },
  { value: "LATE", label: "50 minutes late, 10 km more" },
];

const LOGGED_OUT = "";

const stateLabel = (state: keyof typeof BOOKING_STATE_VIEWS) => BOOKING_STATE_VIEWS[state].label;

function toBookingOption({ id, state, nextState }: DemoSnapshot["openBookings"][number]) {
  return { value: id, label: `${id}: ${stateLabel(state)} → ${stateLabel(nextState)}` };
}

/** State and actions for the demo panel. `onDataChange` runs when screens should reload their data. */
export function useDemoPanel(controls: DemoControls, onDataChange: () => void) {
  // The server has no browser storage, so there is no snapshot there.
  const snapshot = useSyncExternalStore<DemoSnapshot | undefined>(controls.subscribe, controls.getSnapshot, () => undefined);
  const [chosenBookingId, setChosenBookingId] = useState("");

  const revision = snapshot?.revision;
  const lastRevision = useRef(revision);
  useEffect(() => {
    if (lastRevision.current !== undefined && lastRevision.current !== revision) onDataChange();
    lastRevision.current = revision;
  }, [revision, onDataChange]);

  if (!snapshot) return undefined;

  const { settings, users, openBookings } = snapshot;
  // The chosen booking may be finished by now.
  const bookingId = openBookings.some((b) => b.id === chosenBookingId) ? chosenBookingId : (openBookings[0]?.id ?? "");

  return {
    settings,
    userId: settings.userId ?? LOGGED_OUT,
    userOptions: [
      { value: LOGGED_OUT, label: "Not logged in" },
      ...users.map((u) => ({ value: u.id, label: `${ROLE_LABELS[u.role]}: ${u.name}` })),
    ],
    onChooseUser: (userId: string) => controls.changeSettings({ userId: userId === LOGGED_OUT ? null : userId }),
    bookingOptions: openBookings.map(toBookingOption),
    bookingId,
    driverCanCancel: openBookings.some((b) => b.id === bookingId && b.driverCanCancel),
    onDriverCancels() {
      controls.cancelByDriver(bookingId);
      setChosenBookingId(bookingId);
      toast.success(`The driver of ${bookingId} cancelled`);
    },
    onChooseBooking: setChosenBookingId,
    onChangeSettings: controls.changeSettings,
    onPaymentResult(value: string) {
      const option = PAYMENT_OPTIONS.find((o) => o.value === value);
      if (option) controls.changeSettings({ paymentResult: option.value });
    },
    onTripEnd(value: string) {
      const option = TRIP_END_OPTIONS.find((o) => o.value === value);
      if (option) controls.changeSettings({ tripEnd: option.value });
    },
    onAdvance() {
      try {
        controls.advanceBooking(bookingId);
        setChosenBookingId(bookingId);
        toast.success(`${bookingId} moved to its next state`);
      } catch {
        toast.error("This booking can't move forward right now", { description: "No car or driver may be free." });
      }
    },
    onReset() {
      controls.reset();
      toast.success("Sample data was reset");
    },
  };
}
export type DemoPanelState = NonNullable<ReturnType<typeof useDemoPanel>>;
