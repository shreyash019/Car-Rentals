import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { site } from "@car-rentals/web-kit";
import { renderAt } from "@car-rentals/web-kit/testing";
import { Login } from "@/features/auth";
import { services } from "@/lib/services";
import { Roles } from "@/features/roles";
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
    expect((await screen.findByRole("link", { name: "Log in" })).getAttribute("href")).toBe("/login?next=%2Fadmin%2Fpartners%2Fverify%2Fpartner-5");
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

  it("is the only page with work in the menu of centre staff", async () => {
    await logIn("centre@example.com");
    showDesk();
    expect(await screen.findByText("desk page")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Centre desk", current: "page" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Checks" })).toBeNull();
  });

  it.each([
    ["centre@example.com", show, "This page is for admins", "Go to the centre desk", "/admin/centre-desk"],
    ["admin@example.com", showDesk, "This page is for centre staff", "Go to the overview", "/admin"],
  ])("shows %s the way to their own pages", async (email, open, title, link, href) => {
    await logIn(email);
    open();
    expect(await screen.findByRole("heading", { name: title })).toBeTruthy();
    expect(screen.getByRole("link", { name: link }).getAttribute("href")).toBe(href);
    expect(screen.queryByText(/secret page|desk page/)).toBeNull();
  });
});

it.each([
  ["admin@example.com", "Admin (our team)", "Checks"],
  ["centre@example.com", "Centre staff (our team)", "Centre desk"],
])("who does what starts with the role of %s, in their own menu", async (email, role, page) => {
  await logIn(email);
  renderAt("/roles", <Console><Roles /></Console>);
  expect((await screen.findAllByRole("heading", { level: 3 }))[0]?.textContent).toBe(role);
  expect(screen.getByRole("link", { name: page })).toBeTruthy();
  expect(screen.getByRole("link", { name: "Who does what", current: "page" })).toBeTruthy();
});

it.each([
  ["/login", "/login?next=%2Fadmin"],
  ["/login?next=%2Faudit", "/login?next=%2Fadmin%2Faudit"],
])("the old login page %s leads to %s", async (from, to) => {
  // In a browser this leaves the page.
  const replace = vi.spyOn(site, "replace").mockImplementation(() => {});
  renderAt(from, <Login />);
  await waitFor(() => expect(replace).toHaveBeenCalledWith(to));
});
