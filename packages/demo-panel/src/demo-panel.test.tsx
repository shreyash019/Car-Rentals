import { createMemoryStore, createMockBackend } from "@car-rentals/mock-backend";
import { UIProvider } from "@car-rentals/ui";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { DemoPanelView } from "./demo-panel-view";
import { EnabledTripDemoControls } from "./trip-demo-controls";
import { useDemoPanel } from "./use-demo-panel";

function setUp() {
  const { demo } = createMockBackend({ store: createMemoryStore() });
  const onDataChange = vi.fn();
  const Panel = () => <DemoPanelView panel={useDemoPanel(demo, onDataChange)} />;
  render(<UIProvider><Panel /></UIProvider>);
  return { demo, onDataChange };
}

describe("demo panel", () => {
  it("shows the demo note and doesn't reload data at the start", () => {
    const { onDataChange } = setUp();
    expect(screen.getByText("Demo: sample data, no real bookings or payments.")).toBeTruthy();
    expect(onDataChange).not.toHaveBeenCalled();
  });

  it("changes settings, moves a booking and reloads data each time", async () => {
    const { demo, onDataChange } = setUp();
    await userEvent.click(screen.getByRole("button", { name: "Demo controls" }));
    await userEvent.selectOptions(screen.getByLabelText("Use the site as"), "Admin: Maya Pinto");
    expect(demo.getSnapshot().settings.userId).toBe("user-6");
    await userEvent.click(screen.getByRole("switch", { name: /Slow network/ }));
    expect(demo.getSnapshot().settings.slowNetwork).toBe(true);

    await userEvent.selectOptions(screen.getByLabelText("Hourly trips end"), "50 minutes late, 10 km more");
    expect(demo.getSnapshot().settings.tripEnd).toBe("LATE");

    await userEvent.selectOptions(screen.getByLabelText("Move a booking to its next state"), "booking-1");
    await userEvent.click(screen.getByRole("button", { name: "Move forward" }));
    expect(demo.getSnapshot().openBookings.find((b) => b.id === "booking-1")?.state).toBe("SEARCHING_DRIVER");
    expect(screen.getByText("booking-1 moved to its next state")).toBeTruthy();
    expect(onDataChange).toHaveBeenCalledTimes(4);
  });

  it("lets the driver cancel only when there is a driver", async () => {
    const { demo } = setUp();
    await userEvent.click(screen.getByRole("button", { name: "Demo controls" }));
    const booking = screen.getByLabelText("Move a booking to its next state");
    const cancel = screen.getByRole<HTMLButtonElement>("button", { name: "Driver cancels" });
    await userEvent.selectOptions(booking, "booking-1");
    expect(cancel.disabled).toBe(true);
    await userEvent.selectOptions(booking, "booking-3");
    await userEvent.click(cancel);
    expect(demo.getSnapshot().openBookings.find((b) => b.id === "booking-3")?.state).toBe("SEARCHING_DRIVER");
  });

  it("checks a licence, and lets a customer miss the pick-up", async () => {
    const { demo } = setUp();
    await userEvent.click(screen.getByRole("button", { name: "Demo controls" }));
    const approve = screen.getByRole<HTMLButtonElement>("button", { name: "Approve" });
    expect(approve.disabled).toBe(true);
    await userEvent.selectOptions(screen.getByLabelText("Use the site as"), "Customer: Aman Gupta");
    await userEvent.click(approve);
    expect(demo.getSnapshot().licence).toEqual({ state: "APPROVED", canReview: false });
    expect(approve.disabled).toBe(true);

    await userEvent.selectOptions(screen.getByLabelText("Self-drive cars come back"), "Damaged");
    expect(demo.getSnapshot().settings.carReturn).toBe("DAMAGED");

    const ready = demo.getSnapshot().openBookings.find((b) => b.state === "READY_FOR_PICKUP");
    await userEvent.selectOptions(screen.getByLabelText("Move a booking to its next state"), ready?.id ?? "");
    await userEvent.click(screen.getByRole("button", { name: "Customer never collects the car" }));
    expect(demo.getSnapshot().openBookings.some((b) => b.id === ready?.id)).toBe(false);
  });

  it("sends a trip request to a driver who is online", async () => {
    const { demo } = setUp();
    await userEvent.click(screen.getByRole("button", { name: "Demo controls" }));
    const send = screen.getByRole<HTMLButtonElement>("button", { name: "Send a trip request" });
    expect(send.disabled).toBe(true);
    await userEvent.selectOptions(screen.getByLabelText("Cab requests"), "Wait for the driver");
    expect(demo.getSnapshot().settings.driversAnswer).toBe("WAIT");
    await userEvent.selectOptions(screen.getByLabelText("Use the site as"), "Driver: Arjun Das");
    await userEvent.click(send);
    expect(screen.getByText("A sample customer asks for a trip")).toBeTruthy();
    // One request at a time.
    expect(send.disabled).toBe(true);
  });

  it("checks partners, drivers and cars", async () => {
    const { demo } = setUp();
    await userEvent.click(screen.getByRole("button", { name: "Demo controls" }));
    await userEvent.selectOptions(screen.getByLabelText("Partner, driver or car to check"), "Partner: Coastal Drives");
    await userEvent.click(screen.getByRole("button", { name: "Check passed" }));
    expect(demo.getSnapshot().openChecks.some((c) => c.id === "partner-5")).toBe(false);
    expect(screen.getByText("Coastal Drives was approved")).toBeTruthy();

    while (demo.getSnapshot().openChecks.length > 0) await userEvent.click(screen.getByRole("button", { name: "Check failed" }));
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Check failed" }).disabled).toBe(true);
    expect(screen.getByText("Nothing waits for a check.")).toBeTruthy();
  });
});

describe("demo trip", () => {
  const button = (name: string) => screen.getByRole("button", { name });

  it("starts, pauses, speeds up and restarts a trip, and loses its signal", async () => {
    const { demo } = createMockBackend({ store: createMemoryStore() });
    const trip = () => demo.getSnapshot().trips.find((t) => t.id === "booking-3");
    render(<UIProvider><EnabledTripDemoControls bookingId="booking-3" controls={demo} /></UIProvider>);

    await userEvent.click(button("Start"));
    expect(trip()).toMatchObject({ isStarted: true, isPaused: false });
    await userEvent.click(button("Pause"));
    expect(trip()?.isPaused).toBe(true);
    await userEvent.click(button("Continue"));
    await userEvent.click(screen.getByRole("switch", { name: "5 times as fast" }));
    await userEvent.click(screen.getByRole("switch", { name: "Lose the signal" }));
    expect(trip()).toMatchObject({ isPaused: false, isFast: true, hasSignal: false });
    await userEvent.click(screen.getByRole("switch", { name: "Lose the signal" }));
    expect(trip()?.hasSignal).toBe(true);
    await userEvent.click(button("Restart trip"));
    expect(trip()).toMatchObject({ isStarted: false, isFast: false });
  });

  it("shows nothing for a trip without a driver", () => {
    const { demo } = createMockBackend({ store: createMemoryStore() });
    render(<UIProvider><EnabledTripDemoControls bookingId="booking-1" controls={demo} /></UIProvider>);
    expect(demo.getSnapshot().openBookings.some((b) => b.id === "booking-1")).toBe(true);
    expect(screen.queryByRole("region", { name: "Demo trip" })).toBeNull();
  });
});
