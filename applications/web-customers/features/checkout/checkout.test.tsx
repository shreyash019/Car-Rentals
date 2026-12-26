import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { CheckoutStatus, CheckoutView } from "@car-rentals/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { services } from "@/lib/services";
import { address } from "@/test/navigation";
import { renderAt } from "@/test/render";
import { Checkout, PaymentResult } from ".";

const view = (status: CheckoutStatus): CheckoutView => ({
  bookingId: "b1",
  status,
  modeLabel: "Cab",
  facts: [{ label: "From", value: "Station" }],
  price: { lines: [{ id: "BASE_FARE", label: "Base fare", amount: 95 }], total: 95 },
  total: "₹95",
});
const status = (value: CheckoutStatus) => vi.spyOn(services.payments, "getCheckout").mockResolvedValue(view(value));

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
});
