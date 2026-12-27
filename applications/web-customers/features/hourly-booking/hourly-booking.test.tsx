import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GatewayError } from "@car-rentals/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { services } from "@/lib/services";
import { address } from "@/test/navigation";
import { renderAt } from "@/test/render";
import { HourlyOffers } from ".";

const SAMPLE = { email: "priya@example.com", password: "Demo@1234" };
// Far enough away that no sample booking is in the way.
const HREF = "/hourly?pickup=airport&start=2099-03-10T10%3A00&minutes=240&km=40";

const failure = (code: "QUOTE_EXPIRED" | "VEHICLE_UNAVAILABLE" | "INTERNAL_ERROR") =>
  new GatewayError({ code, message: "raw", fieldErrors: {}, retryable: false, requestId: "r-1" });

beforeEach(async () => {
  await services.session.login(SAMPLE);
});
afterEach(() => vi.restoreAllMocks());

describe("choose a car", () => {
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
    await userEvent.dblClick(await screen.findByRole("button", { name: "Choose Sedan" }));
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
    await userEvent.click(await screen.findByRole("button", { name: "Choose Sedan" }));
    expect(await screen.findByText(message)).toBeTruthy();
    expect(find).toHaveBeenCalledTimes(2);
    expect(address()).toBe(HREF);
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Choose Sedan" }).disabled).toBe(false);
  });

  it("shows other problems and keeps the prices", async () => {
    const find = vi.spyOn(services.search, "findHourlyOffers");
    vi.spyOn(services.hourly, "book").mockRejectedValueOnce(failure("INTERNAL_ERROR"));
    renderAt(HREF, <HourlyOffers />);
    await userEvent.click(await screen.findByRole("button", { name: "Choose Sedan" }));
    expect(await screen.findByText(/Something went wrong on our side/)).toBeTruthy();
    expect(find).toHaveBeenCalledTimes(1);
  });

  it("says so when no car is free", async () => {
    vi.spyOn(services.search, "findHourlyOffers").mockResolvedValue({ pickup: "Airport", when: "10 Mar 2099", offers: [] });
    renderAt(HREF, <HourlyOffers />);
    expect(await screen.findByText("No car is free at that time")).toBeTruthy();
  });
});
