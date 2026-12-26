import { Activity, useState } from "react";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { services } from "@/lib/services";
import { address } from "@/test/navigation";
import { renderAt } from "@/test/render";
import { CabConfirm, CabOffers, TripTracker } from ".";

const SAMPLE = { email: "priya@example.com", password: "Demo@1234" };
const SEARCH = "pickup=station&drop=market";
const button = (name: string | RegExp) => screen.getByRole("button", { name });

beforeEach(async () => {
  await services.session.logout();
});

async function chooseSedan() {
  const offers = renderAt(`/cab?${SEARCH}`, <CabOffers />);
  const link = await screen.findByRole("link", { name: "Choose Sedan" });
  const href = link.getAttribute("href") ?? "";
  offers.unmount();
  return href;
}

/** Next.js keeps a page in memory after someone leaves it, and shows the same one when they come back. */
function LeaveAndComeBack() {
  const [isHere, setIsHere] = useState(true);
  return (
    <>
      <button onClick={() => setIsHere(!isHere)}>{isHere ? "Leave" : "Come back"}</button>
      <Activity mode={isHere ? "visible" : "hidden"}>
        <CabOffers />
      </Activity>
    </>
  );
}

it("never shows an earlier price again, because it can be used only once", async () => {
  renderAt(`/cab?${SEARCH}`, <LeaveAndComeBack />);
  const firstPrice = (await screen.findByRole("link", { name: "Choose Sedan" })).getAttribute("href");
  await userEvent.click(button("Leave"));
  await userEvent.click(button("Come back"));
  expect(screen.queryByRole("link", { name: "Choose Sedan" })).toBeNull();
  expect((await screen.findByRole("link", { name: "Choose Sedan" })).getAttribute("href")).not.toBe(firstPrice);
});

describe("confirm a cab", () => {
  it("shows the fare to everyone, but asks people to log in first", async () => {
    const href = await chooseSedan();
    renderAt(href, <CabConfirm />);
    const login = await screen.findByRole("link", { name: "Log in to confirm" });
    expect(login.getAttribute("href")).toBe(`/login?next=${encodeURIComponent(href)}`);
    expect(screen.getByText(/This price is valid until/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Confirm/ })).toBeNull();
  });

  it("books the cab and opens the trip", async () => {
    await services.session.login(SAMPLE);
    renderAt(await chooseSedan(), <CabConfirm />);
    await userEvent.dblClick(await screen.findByRole("button", { name: "Confirm Sedan" }));
    await waitFor(() => expect(address()).toMatch(/^\/bookings\/booking-\d+\/track$/));
    // A double click still makes one booking.
    const current = await services.cab.getCurrentTrip();
    expect(address()).toContain(current?.bookingId);
    await services.bookings.cancel(current?.bookingId ?? "");
  });

  it.each(["/cab/confirm", `/cab/confirm?quote=old&${SEARCH}`])("offers a new price when this one can't be used: %s", async (href) => {
    renderAt(href, <CabConfirm />);
    expect(await screen.findByText("This price has expired")).toBeTruthy();
    const link = screen.getByRole("link", { name: "Get a new price" });
    expect(link.getAttribute("href")).toBe(href.includes(SEARCH) ? `/cab?${SEARCH}` : "/cab");
  });
});

describe("follow a trip", () => {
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

  it("explains a booking that isn't a cab, and one that doesn't exist", async () => {
    const hourly = (await services.bookings.list({ mode: "HOURLY" }))[0]?.id ?? "";
    const other = renderAt(`/bookings/${hourly}/track`, <TripTracker bookingId={hourly} />);
    expect(await screen.findByText("There's nothing to follow here")).toBeTruthy();
    other.unmount();
    renderAt("/bookings/nope/track", <TripTracker bookingId="nope" />);
    expect(await screen.findByText("We couldn't load this trip")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });
});
