import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderAt } from "@car-rentals/web-kit/testing";
import { RequireLogin } from "@/features/auth";
import { services } from "@/lib/services";
import { BookingDetails, Receipt } from ".";

const SAMPLE = { email: "priya@example.com", password: "Demo@1234" };
// Sample trips of this customer: 6 and 8 are finished and paid, 3 is still going on.
beforeEach(async () => {
  await services.session.login(SAMPLE);
});

describe("receipt", () => {
  it("prints, and takes one rating", async () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    renderAt("/bookings/booking-6/receipt", <Receipt bookingId="booking-6" />);
    await userEvent.click(await screen.findByRole("button", { name: "Print" }));
    expect(print).toHaveBeenCalledOnce();

    await userEvent.click(screen.getByRole("button", { name: "Send rating" }));
    expect(await screen.findByText("Choose 1 to 5 stars")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole("radio", { name: "1 star" }));

    await userEvent.click(screen.getByRole("radio", { name: "4 stars" }));
    await userEvent.type(screen.getByLabelText(/^Comment/), "Safe and friendly");
    await userEvent.click(screen.getByRole("button", { name: "Send rating" }));
    expect(await screen.findByRole("heading", { name: "Your rating" })).toBeTruthy();
    expect(screen.getByText("Safe and friendly")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Send rating" })).toBeNull();
  });

  it("isn't there before the payment", async () => {
    renderAt("/bookings/booking-3/receipt", <Receipt bookingId="booking-3" />);
    expect(await screen.findByText("There's no receipt yet")).toBeTruthy();
  });
});

describe("booking details", () => {
  it("shows how a self-drive car looked, and why something was charged", async () => {
    renderAt("/bookings/booking-26", <BookingDetails bookingId="booking-26" />);
    const back = await screen.findByRole("region", { name: "At the return" });
    expect(within(back).getByText("180 km")).toBeTruthy();
    expect(screen.getByRole("region", { name: "At the handover" })).toBeTruthy();
    expect(within(screen.getByRole("region", { name: "Your deposit" })).getByText("The front bumper and one light are broken.")).toBeTruthy();
  });

  it("has no car records for a cab", async () => {
    renderAt("/bookings/booking-6", <BookingDetails bookingId="booking-6" />);
    await screen.findByRole("link", { name: "See the receipt" });
    expect(screen.queryByRole("region", { name: "At the handover" })).toBeNull();
  });

  it("links to what the customer can do next", async () => {
    const open = renderAt("/bookings/booking-3", <BookingDetails bookingId="booking-3" />);
    expect((await screen.findByRole("link", { name: "Follow your trip" })).getAttribute("href")).toBe("/bookings/booking-3/track");
    open.unmount();
    renderAt("/bookings/booking-8", <BookingDetails bookingId="booking-8" />);
    expect((await screen.findByRole("link", { name: "See the receipt" })).getAttribute("href")).toBe("/bookings/booking-8/receipt");
    expect(screen.queryByRole("link", { name: /^Pay / })).toBeNull();
  });

  it("offers the payment as the next step while it is open", async () => {
    const result = await services.search.findHourlyOffers({ pickup: "airport", start: "2099-07-10T10:00", minutes: 240, km: 40 });
    const { bookingId } = await services.hourly.book(result?.offers[0]?.quoteId ?? "");
    renderAt(`/bookings/${bookingId}`, <BookingDetails bookingId={bookingId} />);
    expect((await screen.findByRole("link", { name: /^Pay ₹/ })).getAttribute("href")).toBe(`/checkout/${bookingId}`);
  });

  it("cancels an hourly booking and shows the refund", async () => {
    const result = await services.search.findHourlyOffers({ pickup: "airport", start: "2099-05-10T10:00", minutes: 240, km: 40 });
    const { bookingId } = await services.hourly.book(result?.offers[0]?.quoteId ?? "");
    await services.payments.pay(bookingId);
    renderAt(`/bookings/${bookingId}`, <BookingDetails bookingId={bookingId} />);
    expect(await screen.findByText(/You get a driver before the start on 10 May 2099/)).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Follow your trip" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Cancel booking" }));
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Cancel booking" }));
    expect(await screen.findByText("Refunded")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Cancel booking" })).toBeNull();
  });

  it("extends an hourly booking and shows the new estimate", async () => {
    const result = await services.search.findHourlyOffers({ pickup: "airport", start: "2099-06-10T10:00", minutes: 240, km: 40 });
    const { bookingId } = await services.hourly.book(result?.offers.find((o) => o.id === "SEDAN")?.quoteId ?? "");
    await services.payments.pay(bookingId);
    renderAt(`/bookings/${bookingId}`, <BookingDetails bookingId={bookingId} />);
    await userEvent.click(await screen.findByRole("button", { name: "Extend booking" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Extend your booking" }));
    await userEvent.selectOptions(dialog.getByLabelText("Extra time"), "2 hours");
    expect(await dialog.findByText("10 Jun 2099, 4:00 pm")).toBeTruthy();
    await userEvent.click(dialog.getByRole("button", { name: "Extend booking" }));
    expect((await screen.findAllByText(/10:00 am – 4:00 pm/)).length).toBeGreaterThan(0);
    expect(screen.getByText(/You paid ₹1,480\. After the trip/)).toBeTruthy();
    expect(screen.getByText("6 hours × ₹250")).toBeTruthy();
  });

  it("offers no extra time for a cab or a finished trip", async () => {
    const cab = renderAt("/bookings/booking-3", <BookingDetails bookingId="booking-3" />);
    await screen.findByRole("link", { name: "Follow your trip" });
    expect(screen.queryByRole("button", { name: "Extend booking" })).toBeNull();
    cab.unmount();
    // Sample hourly trip of this customer: finished and paid.
    renderAt("/bookings/booking-15", <BookingDetails bookingId="booking-15" />);
    expect(await screen.findByText("Time used")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Extend booking" })).toBeNull();
  });

  it("asks people to log in, and never loads the booking before that", async () => {
    await services.session.logout();
    const load = vi.spyOn(services.bookings, "get");
    renderAt("/bookings/booking-3", <RequireLogin skeleton={<p>Loading</p>}><BookingDetails bookingId="booking-3" /></RequireLogin>);
    expect((await screen.findByRole("link", { name: "Log in" })).getAttribute("href")).toBe("/login?next=%2Fbookings%2Fbooking-3");
    expect(load).not.toHaveBeenCalled();
    load.mockRestore();
  });
});
