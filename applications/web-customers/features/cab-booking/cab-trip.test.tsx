import { Activity, useState } from "react";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { address, renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { CabConfirm, CabOffers } from ".";

const SAMPLE = { email: "priya@example.com", password: "Demo@1234" };
const SEARCH = "pickup=station&drop=market";
const CONFIRM = /^Confirm .+ - ₹/;
const button = (name: string | RegExp) => screen.getByRole("button", { name });

beforeEach(async () => {
  await services.session.logout();
});

async function chooseSedan() {
  const offers = renderAt(`/cab?${SEARCH}`, <CabOffers />);
  await userEvent.click(await screen.findByRole("radio", { name: /^Sedan/ }));
  const href = screen.getByRole("link", { name: /^Confirm Sedan/ }).getAttribute("href") ?? "";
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
  const firstPrice = (await screen.findByRole("link", { name: CONFIRM })).getAttribute("href");
  await userEvent.click(button("Leave"));
  await userEvent.click(button("Come back"));
  expect(screen.queryByRole("link", { name: CONFIRM })).toBeNull();
  expect((await screen.findByRole("link", { name: CONFIRM })).getAttribute("href")).not.toBe(firstPrice);
});

describe("choose a cab", () => {
  it("shows the whole price of the chosen car, and puts it in the button", async () => {
    renderAt(`/cab?${SEARCH}`, <CabOffers />);
    expect(await screen.findByRole("heading", { name: "Fare for Hatchback" })).toBeTruthy();
    const suv = screen.getByRole<HTMLInputElement>("radio", { name: /^SUV 4 to 6 seats/ });
    await userEvent.click(suv);
    expect(suv.checked).toBe(true);
    const fare = within(screen.getByRole("region", { name: "Fare for SUV" }));
    const total = fare.getByText("Fare").nextElementSibling?.textContent;
    expect(total).toMatch(/^₹/);
    expect(screen.getByRole("link", { name: `Confirm SUV - ${total}` })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Fare for Hatchback" })).toBeNull();
  });

  it("opens the search again with Edit, and closes it after a search", async () => {
    renderAt(`/cab?${SEARCH}`, <CabOffers />);
    const edit = await screen.findByRole("button", { name: "Edit trip" });
    expect(screen.queryByRole("form")).toBeNull();
    await userEvent.click(edit);
    expect(button("Close search").getAttribute("aria-expanded")).toBe("true");
    expect((await screen.findByRole<HTMLInputElement>("combobox", { name: /^Drop/ })).value).toBe("Khan Market");
    // One thing at a time: no old price next to a new search.
    expect(screen.queryByRole("link", { name: CONFIRM })).toBeNull();

    await userEvent.click(button("See cab prices"));
    const title = await screen.findByRole("heading", { level: 1, name: "Choose a car type" });
    expect(document.activeElement).toBe(title);
    expect(screen.queryByRole("form")).toBeNull();
    expect(await screen.findByRole("link", { name: CONFIRM })).toBeTruthy();
  });
});

describe("confirm a cab", () => {
  it("shows the fare to everyone, but asks people to log in first", async () => {
    const href = await chooseSedan();
    renderAt(href, <CabConfirm />);
    const login = await screen.findByRole("link", { name: "Log in to book" });
    expect(login.getAttribute("href")).toBe(`/login?next=${encodeURIComponent(href)}`);
    expect(screen.getByText(/This price is valid until/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Book/ })).toBeNull();
  });

  it("books the cab and opens the trip", async () => {
    await services.session.login(SAMPLE);
    renderAt(await chooseSedan(), <CabConfirm />);
    await userEvent.dblClick(await screen.findByRole("button", { name: "Book Sedan" }));
    await waitFor(() => expect(address()).toMatch(/^\/bookings\/booking-\d+\/track$/));
    // A double click still makes one booking.
    const current = await services.trips.getCurrent();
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
