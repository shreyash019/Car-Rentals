import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GatewayError, type CheckoutStatus, type CheckoutView } from "@car-rentals/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { address, renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { Checkout, PaymentResult } from ".";

const view = (status: CheckoutStatus, more?: Partial<CheckoutView>): CheckoutView => ({
  bookingId: "b1",
  status,
  stage: "AFTER_TRIP",
  modeLabel: "Cab",
  facts: [{ label: "From", value: "Station" }],
  price: { lines: [{ id: "BASE_FARE", label: "Base fare", amount: 95 }], total: 95 },
  total: "₹95",
  searchAgain: { mode: "CAB", form: { pickup: "station", drop: "market" } },
  ...more,
});
const status = (value: CheckoutStatus, more?: Partial<CheckoutView>) =>
  vi.spyOn(services.payments, "getCheckout").mockResolvedValue(view(value, more));
const HOURLY: Partial<CheckoutView> = {
  stage: "BEFORE_TRIP",
  priceNote: "This is an estimate.",
  searchAgain: { mode: "HOURLY", form: { pickup: "airport", start: "2099-03-10T10:00", minutes: "240", km: "40" } },
};
const SEARCH_AGAIN = "/hourly?pickup=airport&start=2099-03-10T10%3A00&minutes=240&km=40";

afterEach(() => vi.restoreAllMocks());

describe("checkout", () => {
  it("pays once and opens the result", async () => {
    status("READY");
    const pay = vi.spyOn(services.payments, "pay").mockResolvedValue();
    renderAt("/checkout/b1", <Checkout bookingId="b1" />);
    await userEvent.dblClick(await screen.findByRole("button", { name: "Pay ₹95" }));
    await waitFor(() => expect(address()).toBe("/checkout/b1/result"));
    expect(pay).toHaveBeenCalledTimes(1);
  });

  it("shows an error and lets people try again when the request fails", async () => {
    status("READY");
    vi.spyOn(services.payments, "pay").mockRejectedValue(new Error("offline"));
    renderAt("/checkout/b1", <Checkout bookingId="b1" />);
    await userEvent.click(await screen.findByRole("button", { name: "Pay ₹95" }));
    expect(await screen.findByText(/Something went wrong on our side/)).toBeTruthy();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Pay ₹95" }).disabled).toBe(false);
  });

  it.each([
    ["NOT_YET", "Your trip isn't finished yet", "/bookings/b1/track"],
    ["PROCESSING", "Your payment is on its way", "/checkout/b1/result"],
    ["PAID", "This is already paid", "/bookings/b1/receipt"],
    ["CLOSED", "There's nothing to pay", "/bookings/b1"],
  ] as const)("has no pay button when the status is %s", async (value, title, href) => {
    status(value);
    renderAt("/checkout/b1", <Checkout bookingId="b1" />);
    expect(await screen.findByText(title)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Pay/ })).toBeNull();
    expect(screen.getByRole("link").getAttribute("href")).toBe(href);
  });

  it("shows a drawing only when the car type is known", async () => {
    status("READY", { carType: "SUV" });
    const known = renderAt("/checkout/b1", <Checkout bookingId="b1" />);
    const heading = await screen.findByRole("heading", { name: "Cab" });
    expect(heading.parentElement?.querySelector("svg")).toBeTruthy();
    known.unmount();
    status("READY");
    renderAt("/checkout/b1", <Checkout bookingId="b1" />);
    expect((await screen.findByRole("heading", { name: "Cab" })).parentElement?.querySelector("svg")).toBeNull();
  });

  it("says how long the car is kept, and that an hourly price is an estimate", async () => {
    status("READY", { ...HOURLY, payBy: "10:42 am" });
    renderAt("/checkout/b1", <Checkout bookingId="b1" />);
    expect(await screen.findByText("We keep this car for you until 10:42 am.")).toBeTruthy();
    expect(screen.getByText(/This is an estimate/)).toBeTruthy();
  });

  it("shows what was already paid when only the difference is left", async () => {
    status("READY", {
      stage: "DIFFERENCE",
      price: { lines: [{ id: "TIME", label: "Car and driver", amount: 1850 }, { id: "PAID", label: "Already paid", amount: -1480 }], total: 370 },
      totalLabel: "Still to pay",
      total: "₹370",
    });
    renderAt("/checkout/b1", <Checkout bookingId="b1" />);
    expect(await screen.findByRole("button", { name: "Pay ₹370" })).toBeTruthy();
    expect(screen.getByText("Already paid")).toBeTruthy();
    expect(screen.getByText("Still to pay")).toBeTruthy();
    expect(screen.queryByText(/This is an estimate/)).toBeNull();
    expect(screen.queryByText(/We keep this car/)).toBeNull();
  });

  it("stops offering to pay when the car is gone", async () => {
    const getCheckout = status("READY", { ...HOURLY, payBy: "10:42 am" });
    vi.spyOn(services.payments, "pay").mockImplementation(async () => {
      getCheckout.mockResolvedValue(view("EXPIRED", HOURLY));
      throw new GatewayError({ code: "VEHICLE_UNAVAILABLE", message: "raw", fieldErrors: {}, retryable: false, requestId: "r-1" });
    });
    renderAt("/checkout/b1", <Checkout bookingId="b1" />);
    await userEvent.click(await screen.findByRole("button", { name: "Pay ₹95" }));
    expect(await screen.findByText("We couldn't keep this car")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Search again" }).getAttribute("href")).toBe(SEARCH_AGAIN);
    expect(screen.queryByRole("button", { name: /Pay/ })).toBeNull();
  });
});

describe("payment result", () => {
  it("never calls an unclear payment failed, and updates by itself", async () => {
    const getCheckout = status("PROCESSING");
    renderAt("/checkout/b1/result", <PaymentResult bookingId="b1" />);
    expect(await screen.findByText("We're still waiting for the result")).toBeTruthy();
    expect(screen.queryByText(/didn't go through/)).toBeNull();
    expect(screen.queryByRole("link", { name: "Try again" })).toBeNull();
    getCheckout.mockResolvedValue(view("PAID"));
    expect(await screen.findByText("You paid ₹95")).toBeTruthy();
  });

  it("offers another try after a failure", async () => {
    status("FAILED");
    renderAt("/checkout/b1/result", <PaymentResult bookingId="b1" />);
    expect((await screen.findByRole("link", { name: "Try again" })).getAttribute("href")).toBe("/checkout/b1");
  });

  it("leads to the booking when the trip is still to come", async () => {
    status("PAID", HOURLY);
    renderAt("/checkout/b1/result", <PaymentResult bookingId="b1" />);
    expect(await screen.findByText(/Your booking is confirmed/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "See the booking" }).getAttribute("href")).toBe("/bookings/b1");
    expect(screen.queryByText(/rate your driver/)).toBeNull();
    // What was booked is below the result.
    expect(screen.getByText("Station")).toBeTruthy();
  });

  it("leads to the receipt after paying the difference", async () => {
    status("PAID", { stage: "DIFFERENCE", total: "₹370" });
    renderAt("/checkout/b1/result", <PaymentResult bookingId="b1" />);
    expect(await screen.findByText("You paid ₹370")).toBeTruthy();
    expect(screen.getByText(/rate your driver/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "See the receipt" }).getAttribute("href")).toBe("/bookings/b1/receipt");
  });
});
