import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { TripTracker } from ".";

const SAMPLE = { email: "priya@example.com", password: "Demo@1234" };
const button = (name: string | RegExp) => screen.getByRole("button", { name });

describe("follow a cab", () => {
  beforeEach(async () => {
    await services.session.login(SAMPLE);
  });

  it("shows the driver, the car, the start code and when it arrives", async () => {
    renderAt("/bookings/booking-3/track", <TripTracker bookingId="booking-3" />);
    expect(await screen.findByRole("heading", { name: "Your driver is on the way" })).toBeTruthy();
    expect(screen.getByText("4821")).toBeTruthy();
    expect(within(screen.getByRole("region", { name: "Driver and car" })).getByText(/^[A-Z]{2} ?00/)).toBeTruthy();
    expect(await screen.findByText(/Arrives in about/)).toBeTruthy();
    expect(screen.getByText("Your car")).toBeTruthy();
  });

  it("asks before it cancels", async () => {
    renderAt("/bookings/booking-3/track", <TripTracker bookingId="booking-3" />);
    await userEvent.click(await screen.findByRole("button", { name: "Cancel trip" }));
    const dialog = await screen.findByRole("alertdialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "Keep trip" }));
    expect(screen.getByRole("heading", { name: "Your driver is on the way" })).toBeTruthy();

    await userEvent.click(button("Cancel trip"));
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Cancel trip" }));
    expect(await screen.findByRole("heading", { name: "This trip was cancelled" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Search again" }).getAttribute("href")).toBe("/cab?pickup=station&drop=tech-park");
  });

  it("explains a car without a driver, and a booking that doesn't exist", async () => {
    const selfDrive = (await services.bookings.list({ mode: "SELF_DRIVE" }))[0]?.id ?? "";
    const other = renderAt(`/bookings/${selfDrive}/track`, <TripTracker bookingId={selfDrive} />);
    expect(await screen.findByText("There's nothing to follow here")).toBeTruthy();
    other.unmount();
    renderAt("/bookings/nope/track", <TripTracker bookingId="nope" />);
    expect(await screen.findByText("We couldn't load this trip")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });
});

describe("follow an hourly booking", () => {
  const logIn = (email: string) => services.session.login({ ...SAMPLE, email });

  it("shows the driver and the start code, but no car before it leaves", async () => {
    // Sample booking of this customer: a driver is assigned, and it starts in 5 hours.
    await logIn("aman@example.com");
    renderAt("/bookings/booking-13/track", <TripTracker bookingId="booking-13" />);
    expect(await screen.findByRole("heading", { name: "Your driver is ready" })).toBeTruthy();
    expect(screen.getByText("7350")).toBeTruthy();
    expect(screen.getByRole("region", { name: "Driver and car" })).toBeTruthy();
    expect(screen.getByRole("figure", { name: "Pickup at Delhi Airport, Terminal 3" })).toBeTruthy();
    expect(screen.queryByText("Your car")).toBeNull();
  });

  it("shows the car during the trip, which can't be cancelled any more", async () => {
    await logIn("nisha@example.com");
    renderAt("/bookings/booking-14/track", <TripTracker bookingId="booking-14" />);
    expect(await screen.findByRole("heading", { name: "You're on your way" })).toBeTruthy();
    expect(await screen.findByText("Your car")).toBeTruthy();
    expect(screen.queryByText("Start code")).toBeNull();
    expect(screen.queryByRole("button", { name: "Cancel trip" })).toBeNull();
  });

  it("says how much comes back before it cancels", async () => {
    await logIn(SAMPLE.email);
    const result = await services.search.findHourlyOffers({ pickup: "airport", start: "2099-03-10T10:00", minutes: 240, km: 40 });
    const { bookingId } = await services.hourly.book(result?.offers[0]?.quoteId ?? "");
    await services.payments.pay(bookingId);
    renderAt(`/bookings/${bookingId}/track`, <TripTracker bookingId={bookingId} />);
    await userEvent.click(await screen.findByRole("button", { name: "Cancel trip" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText(/You get ₹1,200 back/)).toBeTruthy();
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel trip" }));
    expect(await screen.findByRole("heading", { name: "This booking was cancelled" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Search again" }).getAttribute("href")).toBe(
      "/hourly?pickup=airport&start=2099-03-10T10%3A00&minutes=240&km=40",
    );
  });
});
