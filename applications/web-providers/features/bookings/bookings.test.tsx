import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { address, renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { BookingDetails, BookingList } from ".";

const logIn = (email: string) => services.session.login({ email, password: "Demo@1234" });
beforeEach(async () => void (await logIn("partner1@example.com")));

describe("bookings of a partner's cars", () => {
  it("shows them by time, with the chosen part in the link", async () => {
    renderAt("/bookings", <BookingList />);
    expect(await screen.findByText("Return overdue")).toBeTruthy();
    await userEvent.click(screen.getByRole("tab", { name: /^Past/ }));
    expect(address()).toBe("/bookings?tab=past");
    expect((await screen.findAllByText("Completed")).length).toBeGreaterThan(0);
  });

  it("says when there are none", async () => {
    await logIn("partner5@example.com");
    renderAt("/bookings", <BookingList />);
    expect(await screen.findByText("You have no bookings yet")).toBeTruthy();
  });

  it("shows the earnings, and only the first name of the customer", async () => {
    const bookings = await services.partnerWork.listBookings();
    const cab = bookings.find((b) => b.mode === "CAB" && b.state.label === "Completed");
    renderAt("/bookings/x", <BookingDetails bookingId={cab?.id ?? ""} />);
    expect(await screen.findByText("You earned")).toBeTruthy();
    expect(screen.getByText("Platform fee")).toBeTruthy();
    expect(screen.getByText("Aman")).toBeTruthy();
    expect(screen.queryByText(/Gupta/)).toBeNull();
  });

  it("doesn't show the booking of another partner", async () => {
    renderAt("/bookings/booking-3", <BookingDetails bookingId="booking-3" />);
    expect(await screen.findByText("We couldn't load this booking")).toBeTruthy();
  });
});
