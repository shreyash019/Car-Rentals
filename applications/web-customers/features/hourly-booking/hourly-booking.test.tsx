import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GatewayError } from "@car-rentals/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { address, renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { ExtendBooking, HourlyOffers } from ".";

const SAMPLE = { email: "priya@example.com", password: "Demo@1234" };
// Far enough away that no sample booking is in the way.
const HREF = "/hourly?pickup=airport&start=2099-03-10T10%3A00&minutes=240&km=40";

const failure = (code: "EXTENSION_UNAVAILABLE" | "QUOTE_EXPIRED" | "VEHICLE_UNAVAILABLE" | "INTERNAL_ERROR") =>
  new GatewayError({ code, message: "raw", fieldErrors: {}, retryable: false, requestId: "r-1" });

beforeEach(async () => {
  await services.session.login(SAMPLE);
});
afterEach(() => vi.restoreAllMocks());

async function chooseSedan() {
  await userEvent.click(await screen.findByRole("radio", { name: /^Sedan/ }));
  return screen.getByRole<HTMLButtonElement>("button", { name: "Choose Sedan" });
}

describe("choose a car", () => {
  it("shows the full price and the button of the chosen car type only", async () => {
    renderAt(HREF, <HourlyOffers />);
    expect(await screen.findAllByRole("radio")).toHaveLength(4);
    // The first one is chosen from the start.
    expect(screen.getByRole("heading", { name: "Estimate for Hatchback" })).toBeTruthy();
    expect(screen.getAllByText("Car and driver")).toHaveLength(1);
    await chooseSedan();
    expect(screen.getByRole("heading", { name: "Estimate for Sedan" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Choose Hatchback" })).toBeNull();
    expect(screen.getAllByText("Car and driver")).toHaveLength(1);
  });

  it("shows prices to everyone, but asks people to log in before booking", async () => {
    await services.session.logout();
    renderAt(HREF, <HourlyOffers />);
    const [login] = await screen.findAllByRole("link", { name: "Log in to book" });
    expect(login?.getAttribute("href")).toBe(`/login?next=${encodeURIComponent(HREF)}`);
    expect(screen.getByText(/Prices are valid until/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Choose/ })).toBeNull();
  });

  it("books once and opens the checkout", async () => {
    const book = vi.spyOn(services.hourly, "book");
    renderAt(HREF, <HourlyOffers />);
    await userEvent.dblClick(await chooseSedan());
    await waitFor(() => expect(address()).toMatch(/^\/checkout\/booking-\d+$/));
    expect(book).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["QUOTE_EXPIRED", /Those prices had expired/],
    ["VEHICLE_UNAVAILABLE", /The last car of that type was just taken/],
  ] as const)("loads new prices after %s", async (code, message) => {
    const find = vi.spyOn(services.search, "findHourlyOffers");
    vi.spyOn(services.hourly, "book").mockRejectedValueOnce(failure(code));
    renderAt(HREF, <HourlyOffers />);
    await userEvent.click(await chooseSedan());
    expect(await screen.findByText(message)).toBeTruthy();
    expect(find).toHaveBeenCalledTimes(2);
    expect(address()).toBe(HREF);
    expect((await screen.findByRole<HTMLButtonElement>("button", { name: "Choose Sedan" })).disabled).toBe(false);
  });

  it("shows other problems and keeps the prices", async () => {
    const find = vi.spyOn(services.search, "findHourlyOffers");
    vi.spyOn(services.hourly, "book").mockRejectedValueOnce(failure("INTERNAL_ERROR"));
    renderAt(HREF, <HourlyOffers />);
    await userEvent.click(await chooseSedan());
    expect(await screen.findByText(/Something went wrong on our side/)).toBeTruthy();
    expect(find).toHaveBeenCalledTimes(1);
  });

  it("says so when no car is free", async () => {
    vi.spyOn(services.search, "findHourlyOffers").mockResolvedValue({ pickup: "Airport", when: "10 Mar 2099", offers: [] });
    renderAt(HREF, <HourlyOffers />);
    expect(await screen.findByText("No car is free at that time")).toBeTruthy();
  });
});

describe("extend a booking", () => {
  const OPTIONS = [
    { id: "2099-03-10T09:00:00.000Z", label: "30 minutes" },
    { id: "2099-03-10T10:30:00.000Z", label: "2 hours" },
  ];
  const price = { lines: [{ id: "TIME", label: "Car and driver", amount: 1500 }], total: 1980 };

  async function open() {
    renderAt("/bookings/b1", <ExtendBooking bookingId="b1" options={OPTIONS} />);
    await userEvent.click(screen.getByRole("button", { name: "Extend booking" }));
    return within(await screen.findByRole("dialog", { name: "Extend your booking" }));
  }

  it("shows the cost of each choice, then extends once", async () => {
    const preview = vi
      .spyOn(services.hourly, "previewExtension")
      .mockImplementation(async (_, end) => ({ end: end === OPTIONS[1]?.id ? "10 Mar 2099, 4:00 pm" : "10 Mar 2099, 2:30 pm", extra: "₹500", price }));
    const extend = vi.spyOn(services.hourly, "extend").mockResolvedValue({ end: "10 Mar 2099, 4:00 pm" });
    const dialog = await open();
    expect(await dialog.findByText("10 Mar 2099, 2:30 pm")).toBeTruthy();
    await userEvent.selectOptions(dialog.getByLabelText("Extra time"), "2 hours");
    expect(await dialog.findByText("10 Mar 2099, 4:00 pm")).toBeTruthy();
    expect(dialog.getByText("New estimate")).toBeTruthy();
    expect(preview).toHaveBeenLastCalledWith("b1", OPTIONS[1]?.id);
    expect(extend).not.toHaveBeenCalled();

    await userEvent.dblClick(dialog.getByRole("button", { name: "Extend booking" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(extend).toHaveBeenCalledTimes(1);
    expect(extend).toHaveBeenCalledWith("b1", OPTIONS[1]?.id);
    expect(await screen.findByText("Your booking is longer now")).toBeTruthy();
  });

  it("says when more time isn't possible, and lets people choose less", async () => {
    vi.spyOn(services.hourly, "previewExtension").mockImplementation(async (_, end) => {
      if (end === OPTIONS[1]?.id) throw failure("EXTENSION_UNAVAILABLE");
      return { end: "10 Mar 2099, 2:30 pm", extra: "₹125", price };
    });
    const dialog = await open();
    const confirm = dialog.getByRole<HTMLButtonElement>("button", { name: "Extend booking" });
    await userEvent.selectOptions(dialog.getByLabelText("Extra time"), "2 hours");
    expect(await dialog.findByText(/has another booking soon after yours/)).toBeTruthy();
    expect(confirm.disabled).toBe(true);
    await userEvent.selectOptions(dialog.getByLabelText("Extra time"), "30 minutes");
    expect(await dialog.findByText("10 Mar 2099, 2:30 pm")).toBeTruthy();
    expect(confirm.disabled).toBe(false);
  });

  it("stays open and explains when it doesn't work", async () => {
    vi.spyOn(services.hourly, "previewExtension").mockResolvedValue({ end: "10 Mar 2099, 2:30 pm", extra: "₹125", price });
    vi.spyOn(services.hourly, "extend").mockRejectedValue(failure("INTERNAL_ERROR"));
    const dialog = await open();
    await dialog.findByText("10 Mar 2099, 2:30 pm");
    await userEvent.click(dialog.getByRole("button", { name: "Extend booking" }));
    expect(await dialog.findByText(/Something went wrong on our side/)).toBeTruthy();
    expect(dialog.getByRole<HTMLButtonElement>("button", { name: "Extend booking" }).disabled).toBe(false);
  });
});
