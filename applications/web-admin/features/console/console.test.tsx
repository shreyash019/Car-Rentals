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
    ["centre@example.com", "Hello Rahul Sen, your pages aren't ready yet"],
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

describe("log in", () => {
  it("goes to the page that was asked for", async () => {
    await services.session.logout();
    renderAt("/login?next=%2Faudit", <Login />);
    await userEvent.type(await screen.findByLabelText(/Email/), "admin@example.com");
    await userEvent.type(screen.getByLabelText(/^Password/), "Demo@1234");
    await userEvent.click(screen.getByRole("button", { name: "Log in" }));
    await expect.poll(address).toBe("/audit");
  });
});
