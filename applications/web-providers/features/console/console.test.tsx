import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { Console, DriverConsole } from ".";

const logIn = (email: string) => services.session.login({ email, password: "Demo@1234" });
const show = () => renderAt("/vehicles", <Console>secret page</Console>);

afterEach(() => vi.restoreAllMocks());

describe("partner pages", () => {
  it("open for a partner, with the menu", async () => {
    await logIn("partner1@example.com");
    show();
    expect(await screen.findByText("secret page")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Cars" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("button", { name: /Asha/ })).toBeTruthy();
  });

  it("open while the business is being checked", async () => {
    await logIn("partner5@example.com");
    show();
    expect(await screen.findByText("secret page")).toBeTruthy();
  });

  it("ask people to log in, and bring them back", async () => {
    await services.session.logout();
    show();
    expect((await screen.findByRole("link", { name: "Log in" })).getAttribute("href")).toBe("/login?next=%2Fvehicles");
    expect(screen.queryByText("secret page")).toBeNull();
    expect(screen.queryByRole("link", { name: "Cars" })).toBeNull();
  });

  it("stay closed for other accounts", async () => {
    await logIn("priya@example.com");
    show();
    expect(await screen.findByText("You're logged in as Priya Sharma")).toBeTruthy();
    expect(screen.queryByText("secret page")).toBeNull();
  });

  it("show an error with a retry when the business can't load", async () => {
    await logIn("partner1@example.com");
    vi.spyOn(services.partner, "getAccount").mockRejectedValue(new Error("offline"));
    show();
    expect(await screen.findByText("We couldn't load your business")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });
});

describe("driver pages", () => {
  const showDriver = () => renderAt("/driver/trips/booking-1", <DriverConsole>secret page</DriverConsole>);

  it("open for a driver, with a bar at the bottom", async () => {
    await logIn("arjun@example.com");
    showDriver();
    expect(await screen.findByText("secret page")).toBeTruthy();
    // The side menu of large screens, and the bar of small ones.
    const links = screen.getAllByRole("link", { name: "Trips" });
    expect(links.map((link) => link.getAttribute("aria-current"))).toEqual(["page", "page"]);
    expect(screen.queryByRole("button", { name: "Menu" })).toBeNull();
  });

  it("ask people to log in, and bring them back", async () => {
    await services.session.logout();
    showDriver();
    expect((await screen.findByRole("link", { name: "Log in" })).getAttribute("href")).toBe("/login?next=%2Fdriver%2Ftrips%2Fbooking-1");
  });

  it("stay closed for partners, who find the way to their own pages", async () => {
    await logIn("partner1@example.com");
    showDriver();
    expect(await screen.findByRole("heading", { name: "This page is for drivers" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Go to your pages" }).getAttribute("href")).toBe("/dashboard");
    expect(screen.queryByText("secret page")).toBeNull();
  });
});
