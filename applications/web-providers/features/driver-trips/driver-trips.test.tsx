import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { DriverTripDetailsView } from "@car-rentals/core";
import { address, renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { DriverTrip, DriverTripList } from ".";

const logIn = (email: string) => services.session.login({ email, password: "Demo@1234" });
/** The trip before a test changes it. */
let planned: DriverTripDetailsView;
beforeAll(async () => {
  await logIn("driver5@example.com");
  planned = await services.driverTrips.get("booking-13");
});
beforeEach(async () => void (await logIn("driver5@example.com")));
afterEach(() => vi.restoreAllMocks());

const showTrip = () => renderAt("/driver/trips/booking-13", <DriverTrip tripId="booking-13" />);
const typeCode = async (code: string) => {
  await userEvent.click(await screen.findByRole("textbox", { name: /Start code/ }));
  await userEvent.keyboard(code);
};

describe("trips of a driver", () => {
  it("shows them by time, with the chosen part in the link", async () => {
    renderAt("/driver/trips?tab=upcoming", <DriverTripList />);
    expect(await screen.findByRole("link", { name: /for Aman/ })).toBeTruthy();
    await userEvent.click(screen.getByRole("tab", { name: /^Past/ }));
    expect(address()).toBe("/driver/trips?tab=past");
  });

  it("starts with the code of the customer, and ends with the km", async () => {
    showTrip();
    expect(await screen.findByRole("heading", { name: "Pick up Aman" })).toBeTruthy();
    expect(screen.getByText("You will earn about")).toBeTruthy();
    // The code belongs to the customer.
    expect(document.body.textContent).not.toContain("7350");
    await userEvent.click(screen.getByRole("button", { name: "Start trip" }));
    expect(await screen.findByText("Enter the 4-digit code")).toBeTruthy();
    await typeCode("0000");
    await userEvent.click(screen.getByRole("button", { name: "Start trip" }));
    expect(await screen.findByText("This isn't the right code. Ask the customer again.")).toBeTruthy();
    // The field is empty and has the focus again.
    await userEvent.keyboard("7350");
    await userEvent.click(screen.getByRole("button", { name: "Start trip" }));

    expect(await screen.findByRole("heading", { name: "Drive Aman" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "I can't do this trip" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Finish trip" }));
    expect(screen.getByLabelText(/^Distance driven/).getAttribute("aria-invalid")).toBe("true");
    await userEvent.type(screen.getByLabelText(/^Distance driven/), "75");
    await userEvent.click(screen.getByRole("button", { name: "Finish trip" }));
    expect(await screen.findByRole("heading", { name: "Trip finished" })).toBeTruthy();
    expect(screen.getByText("75 km")).toBeTruthy();
    expect(screen.getByText("You earned")).toBeTruthy();
  });

  it("asks for no code before the trip can start", async () => {
    vi.spyOn(services.driverTrips, "get").mockResolvedValue({ ...planned, step: "WAIT" });
    showTrip();
    expect(await screen.findByText(/You can start the trip from/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Start trip" })).toBeNull();
    expect(screen.getByRole("button", { name: "I can't do this trip" })).toBeTruthy();
  });

  it("gives a trip away after a question", async () => {
    vi.spyOn(services.driverTrips, "get").mockResolvedValue(planned);
    const cancel = vi.spyOn(services.driverTrips, "cancel").mockResolvedValue(undefined);
    showTrip();
    await userEvent.click(await screen.findByRole("button", { name: "I can't do this trip" }));
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Cancel trip" }));
    await waitFor(() => expect(address()).toBe("/driver"));
    expect(cancel).toHaveBeenCalledWith(expect.objectContaining({ id: "booking-13", driverId: "driver-5" }));
  });

  it("doesn't show trips of other drivers", async () => {
    await logIn("arjun@example.com");
    showTrip();
    expect(await screen.findByText("We couldn't load this trip")).toBeTruthy();
  });
});
