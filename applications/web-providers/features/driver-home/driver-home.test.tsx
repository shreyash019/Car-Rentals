import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DriverHomeView } from "@car-rentals/core";
import { address, renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { DriverHome } from ".";

const logIn = (email: string) => services.session.login({ email, password: "Demo@1234" });
beforeEach(async () => void (await logIn("arjun@example.com")));
afterEach(() => vi.restoreAllMocks());

const BASE: DriverHomeView = { firstName: "Arjun", isOnline: true, isApproved: true, next: [], today: { trips: 0, earned: 0 } };
const show = (home: Partial<DriverHomeView> = {}) => {
  vi.spyOn(services.driverTrips, "getHome").mockResolvedValue({ ...BASE, ...home });
  renderAt("/driver", <DriverHome />);
};
const request = (seconds: number): DriverHomeView["request"] => ({
  bookingId: "booking-99",
  pickup: "New Delhi Railway Station",
  drop: "Khan Market",
  toPickup: "About 4 min to the pickup",
  distance: "5 km",
  car: "Maruti Swift, XX 00 CR 0001",
  earn: 29,
  expiresAt: new Date(Date.now() + seconds * 1000).toISOString(),
  mapLabel: "Trip",
  markers: [],
  route: [],
});

describe("start page of a driver", () => {
  it("goes offline and online again", async () => {
    renderAt("/driver", <DriverHome />);
    const online = await screen.findByRole("switch", { name: /You're online/ });
    expect(screen.getByText("Waiting for a trip")).toBeTruthy();
    await userEvent.click(online);
    expect(await screen.findByText("Go online when you're ready to drive.")).toBeTruthy();
    await waitFor(() => expect(screen.getByRole<HTMLInputElement>("switch").disabled).toBe(false));
    await userEvent.click(screen.getByRole("switch", { name: /You're offline/ }));
    expect(await screen.findByText("Waiting for a trip")).toBeTruthy();
  });

  it("tells a blocked driver why, and doesn't let them go online", async () => {
    show({ isOnline: false, isApproved: true, blockedReason: "Please call us about your last trip." });
    expect(await screen.findByText("You're blocked, so you get no new trips")).toBeTruthy();
    expect(screen.getByText("Please call us about your last trip.")).toBeTruthy();
    expect(screen.getByRole<HTMLInputElement>("switch").disabled).toBe(true);
  });

  it("shows a planned trip", async () => {
    await logIn("driver5@example.com");
    renderAt("/driver", <DriverHome />);
    expect(await screen.findByRole("heading", { name: "Coming up" })).toBeTruthy();
    expect(screen.getByRole("link", { name: /for Aman/ }).getAttribute("href")).toBe("/driver/trips/booking-13");
  });

  it("keeps drivers offline until their licence is approved", async () => {
    show({ isOnline: false, isApproved: false, licence: { needsYou: true, message: "Send us your driving licence first." } });
    expect(await screen.findByText("You can't go online yet")).toBeTruthy();
    expect(screen.getByText("Send us your driving licence first.")).toBeTruthy();
    expect(screen.getByRole<HTMLInputElement>("switch").disabled).toBe(true);
    expect(screen.getByRole("link", { name: "See your licence" }).getAttribute("href")).toBe("/driver/documents");
  });

  it("only informs a driver while the licence is being checked", async () => {
    show({ isOnline: false, isApproved: false, licence: { needsYou: false, message: "We're checking your driving licence." } });
    expect(await screen.findByText("We're checking your driving licence.")).toBeTruthy();
    expect(screen.getByText("Nothing needs you right now.")).toBeTruthy();
    expect(screen.queryByRole("link", { name: "See your licence" })).toBeNull();
  });

  it("opens the trip after a yes", async () => {
    const accept = vi.spyOn(services.driverTrips, "accept").mockResolvedValue(undefined as never);
    show({ request: request(60) });
    expect(await screen.findByText(/^Answer within (60|59) s$/)).toBeTruthy();
    expect(screen.getAllByRole("status").map((status) => status.textContent)).toContain("New trip request");
    await userEvent.click(screen.getByRole("button", { name: "Accept" }));
    await waitFor(() => expect(address()).toBe("/driver/trips/booking-99"));
    expect(accept).toHaveBeenCalledWith("booking-99");
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "No, thanks" }).disabled).toBe(true);
  });

  it("closes the request when the time is up", async () => {
    show({ request: request(-1) });
    expect(await screen.findByText("The time is up")).toBeTruthy();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "Accept" }).disabled).toBe(true);
  });

  it("says when the answer didn't arrive", async () => {
    vi.spyOn(services.driverTrips, "refuse").mockRejectedValue(new Error("offline"));
    show({ request: request(60) });
    await userEvent.click(await screen.findByRole("button", { name: "No, thanks" }));
    expect(await screen.findByText("We couldn't send your answer")).toBeTruthy();
    expect(screen.getByRole<HTMLButtonElement>("button", { name: "No, thanks" }).disabled).toBe(false);
  });

  it("offers a retry when nothing loads", async () => {
    vi.spyOn(services.driverTrips, "getHome").mockRejectedValue(new Error("offline"));
    renderAt("/driver", <DriverHome />);
    expect(await screen.findByText("We couldn't load your trips")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });
});
