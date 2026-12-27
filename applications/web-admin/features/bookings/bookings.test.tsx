import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { address, renderAt } from "@car-rentals/web-kit/testing";
import { MoneyList } from "@/features/money";
import { services } from "@/lib/services";
import { BookingDetails, BookingList } from ".";

beforeEach(async () => void (await services.session.login({ email: "admin@example.com", password: "Demo@1234" })));

describe("bookings of everyone", () => {
  it("search and filter in the link", async () => {
    renderAt("/bookings?tab=past", <BookingList />);
    await userEvent.type(await screen.findByRole("searchbox"), "Aman{Enter}");
    await waitFor(() => expect(address()).toBe("/bookings?tab=past&q=Aman"));
    await userEvent.selectOptions(screen.getByLabelText("Show"), "CAB");
    await waitFor(() => expect(address()).toBe("/bookings?tab=past&mode=CAB&q=Aman"));
    for (const row of screen.getAllByRole("row").slice(1)) expect(row.textContent).toContain("Aman Gupta");
  });

  it("can be cancelled before the start, with a reason for the customer", async () => {
    const booking = (await services.adminBookings.list()).find((b) => b.state.label === "Confirmed");
    if (!booking) throw new Error("No booking");
    renderAt(`/bookings/${booking.id}`, <BookingDetails bookingId={booking.id} />);
    await userEvent.click(await screen.findByRole("button", { name: "Cancel this booking" }));
    expect(screen.getByText(/^The customer reads this\. The customer gets ₹[\d,]+ back\.$/)).toBeTruthy();
    await userEvent.type(screen.getByLabelText(/^Reason/), "The car has broken down.");
    await userEvent.click(screen.getByRole("button", { name: "Cancel the booking" }));
    expect(await screen.findByText("Cancelled by an admin")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Cancel this booking" })).toBeNull();
  });

  it("can't be cancelled when they run", async () => {
    const booking = (await services.adminBookings.list()).find((b) => b.isLate);
    if (!booking) throw new Error("No booking");
    renderAt(`/bookings/${booking.id}`, <BookingDetails bookingId={booking.id} />);
    expect(await screen.findByText("What happened")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Cancel this booking" })).toBeNull();
  });
});

describe("money", () => {
  it("shows what was paid back, with a link to the booking", async () => {
    renderAt("/payments?show=REFUNDED", <MoneyList name="payments" />);
    expect((await screen.findAllByText(/^Back:/)).length).toBe(screen.getAllByRole("row").length - 1);
    expect(screen.getAllByRole("link")[0]?.getAttribute("href")).toMatch(/^\/bookings\/booking-/);
  });

  it("shows held deposits", async () => {
    renderAt("/deposits?show=HELD", <MoneyList name="deposits" />);
    expect(await screen.findAllByText("Held", { selector: "span" })).not.toHaveLength(0);
  });
});
