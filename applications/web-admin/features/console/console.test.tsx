import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { address, renderAt } from "@car-rentals/web-kit/testing";
import { Login } from "@/features/auth";
import { services } from "@/lib/services";
import { Console } from ".";

const logIn = (email: string) => services.session.login({ email, password: "Demo@1234" });
const show = () => renderAt("/partners/verify/partner-5", <Console>secret page</Console>);

describe("admin pages", () => {
  it("open for an admin, with the menu", async () => {
    await logIn("admin@example.com");
    show();
    expect(await screen.findByText("secret page")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Checks" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Partners" }).getAttribute("aria-current")).toBeNull();
  });

  it("ask people to log in, and bring them back", async () => {
    await services.session.logout();
    show();
    expect((await screen.findByRole("link", { name: "Log in" })).getAttribute("href")).toBe("/login?next=%2Fpartners%2Fverify%2Fpartner-5");
    expect(screen.queryByText("secret page")).toBeNull();
    expect(screen.queryByRole("link", { name: "Checks" })).toBeNull();
  });

  it.each([
    ["priya@example.com", "You're logged in as Priya Sharma"],
    ["partner1@example.com", "You're logged in as Asha Verma"],
  ])("stay closed for %s", async (email, message) => {
    await logIn(email);
    show();
    expect(await screen.findByText(message)).toBeTruthy();
    expect(screen.queryByText("secret page")).toBeNull();
    expect(screen.queryByRole("link", { name: "Checks" })).toBeNull();
  });
});

describe("the centre desk", () => {
  const showDesk = () => renderAt("/centre-desk/booking-31/handover", <Console>desk page</Console>);

  it("is the only page in the menu of centre staff", async () => {
    await logIn("centre@example.com");
    showDesk();
    expect(await screen.findByText("desk page")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Centre desk", current: "page" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Checks" })).toBeNull();
  });

  it.each([
    ["centre@example.com", show, "This page is for admins", "Go to Centre desk", "/centre-desk"],
    ["admin@example.com", showDesk, "This page is for centre staff", "Go to Overview", "/"],
  ])("shows %s the way to their own pages", async (email, open, title, link, href) => {
    await logIn(email);
    open();
    expect(await screen.findByRole("heading", { name: title })).toBeTruthy();
    expect(screen.getByRole("link", { name: link }).getAttribute("href")).toBe(href);
    expect(screen.queryByText(/secret page|desk page/)).toBeNull();
  });
});

describe("log in", () => {
  it.each([
    ["/login?next=%2Faudit", "admin@example.com", "/audit"],
    ["/login?next=%2Faudit", "centre@example.com", "/centre-desk"],
    ["/login?next=%2Fcentre-desk%2Fbooking-31%2Fhandover", "centre@example.com", "/centre-desk/booking-31/handover"],
  ])("%s takes %s to %s", async (from, email, to) => {
    await services.session.logout();
    renderAt(from, <Login />);
    await userEvent.type(await screen.findByLabelText(/Email/), email);
    await userEvent.type(screen.getByLabelText(/^Password/), "Demo@1234");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));
    await expect.poll(address).toBe(to);
  });
});
