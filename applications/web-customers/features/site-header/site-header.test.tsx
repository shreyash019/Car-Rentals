import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { address, renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { SiteHeader } from ".";

describe("site header", () => {
  it("sends people to log in and brings them back", async () => {
    await services.session.logout();
    renderAt("/cab?pickup=station&drop=market", <SiteHeader />);
    const login = await screen.findByRole("link", { name: "Log in" });
    expect(login.getAttribute("href")).toBe("/login?next=%2Fcab%3Fpickup%3Dstation%26drop%3Dmarket");
    expect(screen.getByRole("link", { name: "Cab" }).getAttribute("aria-current")).toBe("page");
  });

  it("shows the main pages only", async () => {
    renderAt("/", <SiteHeader />);
    const nav = await screen.findByRole("navigation", { name: "Main" });
    expect(within(nav).getAllByRole("link").map((link) => link.textContent)).toEqual(["Cab", "Hourly", "Self-drive", "Offers", "Help"]);
  });

  it("logs out from the account menu", async () => {
    await services.session.login({ email: "priya@example.com", password: "Demo@1234" });
    renderAt("/hourly", <SiteHeader />);
    await userEvent.click(await screen.findByRole("button", { name: /Priya/ }));
    // The sample customer has a trip that is still going on.
    expect((await screen.findByRole("menuitem", { name: "Current trip" })).getAttribute("href")).toBe("/bookings/booking-3/track");
    expect(screen.getByRole("menuitem", { name: "Driving licence" }).getAttribute("href")).toBe("/account/documents");
    expect(screen.getByRole("menuitem", { name: "Your bookings" }).getAttribute("href")).toBe("/bookings");
    expect(screen.getByRole("menuitem", { name: /^Notifications \(\d+ new\)$/ }).getAttribute("href")).toBe("/account/notifications");
    await userEvent.click(await screen.findByRole("menuitem", { name: "Log out" }));
    expect(await screen.findByRole("link", { name: "Log in" })).toBeTruthy();
    await waitFor(() => expect(address()).toBe("/"));
    expect(await services.session.getUser()).toBeNull();
  });

  it("leads partners to their own pages", async () => {
    await services.session.login({ email: "partner1@example.com", password: "Demo@1234" });
    renderAt("/", <SiteHeader />);
    await userEvent.click(await screen.findByRole("button", { name: /Asha/ }));
    expect(screen.queryByRole("menuitem", { name: "Your bookings" })).toBeNull();
    await userEvent.click(await screen.findByRole("menuitem", { name: "Go to your dashboard" }));
    expect(address()).toBe("/providers/dashboard");
  });
});
