import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { site } from "@car-rentals/web-kit";
import { address, renderAt } from "@car-rentals/web-kit/testing";
import { Login } from "@/features/auth";
import { PublicHeader } from "@/features/public-site";
import { services } from "@/lib/services";
import { Roles } from "@/features/roles";
import { Console, DriverConsole, OpenConsole } from ".";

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
    // Whose pages these are, and the way to the customer site.
    expect(screen.getByText("Partners")).toBeTruthy();
    expect(within(screen.getByRole("contentinfo")).getByRole("link", { name: "Help" }).getAttribute("href")).toBe("/roles");
  });

  it("open while the business is being checked", async () => {
    await logIn("partner5@example.com");
    show();
    expect(await screen.findByText("secret page")).toBeTruthy();
  });

  it("ask people to log in, and bring them back", async () => {
    await services.session.logout();
    show();
    expect((await screen.findByRole("link", { name: "Log in" })).getAttribute("href")).toBe("/login?next=%2Fproviders%2Fvehicles");
    expect(screen.queryByText("secret page")).toBeNull();
    expect(screen.queryByRole("link", { name: "Cars" })).toBeNull();
  });

  it("stay closed for other accounts", async () => {
    await logIn("priya@example.com");
    show();
    expect(await screen.findByText("You're logged in as Priya Sharma")).toBeTruthy();
    expect(screen.queryByText("secret page")).toBeNull();
    // Another account, and then back to this page.
    await userEvent.click(screen.getByRole("button", { name: "Use another account" }));
    await waitFor(() => expect(address()).toBe("/login?next=%2Fproviders%2Fvehicles"));
    expect(await services.session.getUser()).toBeNull();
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
    expect((await screen.findByRole("link", { name: "Log in" })).getAttribute("href")).toBe("/login?next=%2Fproviders%2Fdriver%2Ftrips%2Fbooking-1");
  });

  it("stay closed for partners, who find the way to their own pages", async () => {
    await logIn("partner1@example.com");
    showDriver();
    expect(await screen.findByRole("heading", { name: "This page is for drivers" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Go to your dashboard" }).getAttribute("href")).toBe("/providers/dashboard");
    expect(screen.queryByText("secret page")).toBeNull();
  });
});

describe("the page about who does what", () => {
  const showRoles = () => renderAt("/roles", <OpenConsole><Roles /></OpenConsole>);
  const firstRole = async () => (await screen.findAllByRole("heading", { level: 3 }))[0]?.textContent;

  it.each([
    ["partner1@example.com", "Partner", "Settings"],
    ["arjun@example.com", "Driver", "Trips"],
  ])("starts with the role of %s, in their own menu", async (email, role, page) => {
    await logIn(email);
    showRoles();
    expect(await firstRole()).toBe(role);
    expect(screen.getByText("This is you")).toBeTruthy();
    expect(screen.getAllByRole("link", { name: page }).length).toBeGreaterThan(0);
  });

  it("is open for everyone else too", async () => {
    await services.session.logout();
    showRoles();
    expect(await screen.findByRole("table", { name: "Who starts and who finishes" })).toBeTruthy();
    expect(screen.queryByText("This is you")).toBeNull();
    expect(screen.queryByRole("link", { name: "Cars" })).toBeNull();
  });

  it("is in the menu under the name of a driver, because the bar is full", async () => {
    await logIn("arjun@example.com");
    renderAt("/driver", <DriverConsole>page</DriverConsole>);
    await userEvent.click(await screen.findByRole("button", { name: /Arjun/ }));
    expect((await screen.findByRole("menuitem", { name: "Who does what" })).getAttribute("href")).toBe("/roles");
  });
});

describe("the old login page", () => {
  it.each([
    ["/login", "/login?next=%2Fproviders%2Fdashboard"],
    ["/login?next=%2Fdriver", "/login?next=%2Fproviders%2Fdriver"],
    ["/login?next=%2Fbookings%3Ftab%3Dpast", "/login?next=%2Fproviders%2Fbookings%3Ftab%3Dpast"],
  ])("%s leads to %s", async (from, to) => {
    // In a browser this leaves the page.
    const replace = vi.spyOn(site, "replace").mockImplementation(() => {});
    renderAt(from, <Login />);
    await waitFor(() => expect(replace).toHaveBeenCalledWith(to));
    expect(screen.getByRole("link", { name: "Go to the login" }).getAttribute("href")).toBe(to);
  });
});

describe("header of the partner site", () => {
  it("knows who is logged in, and leads to their own pages", async () => {
    await logIn("arjun@example.com");
    renderAt("/", <PublicHeader />);
    await userEvent.click(await screen.findByRole("button", { name: /Arjun/ }));
    expect(screen.queryByRole("link", { name: "Log in" })).toBeNull();
    await userEvent.click(await screen.findByRole("menuitem", { name: "Go to your driver pages" }));
    expect(address()).toBe("/providers/driver");
  });

  it("has the login for everyone else", async () => {
    await services.session.logout();
    renderAt("/", <PublicHeader />);
    expect((await screen.findByRole("link", { name: "Log in" })).getAttribute("href")).toBe("/login?next=%2Fproviders%2Fdashboard");
  });
});
