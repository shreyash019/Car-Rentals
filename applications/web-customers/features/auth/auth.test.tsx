import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { address, renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { ForgotPassword, Login, Register, RequireLogin, Verify } from ".";
import { LoginView } from "./views/login-view";

const SAMPLE = { email: "priya@example.com", password: "Demo@1234" };
const type = async (label: string | RegExp, text: string) => userEvent.type(await screen.findByLabelText(label), text);
const field = <T extends string>(name: T) => ({ name, onChange: async () => {}, onBlur: async () => {}, ref() {} });
const click = (name: string) => userEvent.click(screen.getByRole("button", { name }));

beforeEach(() => services.session.logout());

describe("log in", () => {
  it("explains missing details and moves focus to the first one", async () => {
    renderAt("/login", <Login />);
    await screen.findByLabelText(/^Email/);
    await click("Log in");
    expect(await screen.findByText("Enter your email")).toBeTruthy();
    expect(screen.getByText("Enter your password")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText(/^Email/));
  });

  it("goes back to the page the person came from", async () => {
    renderAt("/login?next=%2Fcab%3Fpickup%3Dstation", <Login />);
    await type(/^Email/, SAMPLE.email);
    await type(/^Password/, SAMPLE.password);
    await click("Log in");
    await waitFor(() => expect(address()).toBe("/cab?pickup=station"));
    expect(await services.session.getUser()).toMatchObject({ email: SAMPLE.email });
  });

  it("shows a simple message for a wrong password and stays here", async () => {
    renderAt("/login", <Login />);
    await type(/^Email/, SAMPLE.email);
    await type(/^Password/, "Wrong123");
    await click("Log in");
    expect(await screen.findByText(/That email or password isn't right/)).toBeTruthy();
    expect(address()).toBe("/login");
  });

  it("tells people who are already logged in", async () => {
    await services.session.login(SAMPLE);
    renderAt("/login?next=%2Fhourly", <Login />);
    expect(screen.queryByLabelText(/^Email/)).toBeNull();
    expect((await screen.findByRole("link", { name: "Continue as Priya Sharma" })).getAttribute("href")).toBe("/hourly");
    expect(screen.queryByText(/needs another account/)).toBeNull();
  });

  it.each([
    ["/login", "partner1@example.com", "/providers/dashboard"],
    ["/login", "arjun@example.com", "/providers/driver"],
    ["/login", "admin@example.com", "/admin"],
    ["/login?next=%2Fadmin%2Faudit", "centre@example.com", "/admin/centre-desk"],
    ["/login?next=%2Fadmin%2Faudit", "admin@example.com", "/admin/audit"],
    ["/login?next=%2Fcab", "arjun@example.com", "/providers/driver"],
  ])("%s takes %s to %s", async (from, email, to) => {
    renderAt(from, <Login />);
    await type(/^Email/, email);
    await type(/^Password/, SAMPLE.password);
    await click("Log in");
    await waitFor(() => expect(address()).toBe(to));
  });

  it("says which account a page needs", async () => {
    renderAt("/login?next=%2Fproviders%2Fdriver", <Login />);
    expect(await screen.findByText(/use a driver account/)).toBeTruthy();
  });

  it("lets someone with the wrong account use another one", async () => {
    await services.session.login(SAMPLE);
    renderAt("/login?next=%2Fproviders%2Fdashboard", <Login />);
    expect(await screen.findByText(/needs another account/)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Continue as Priya Sharma" }).getAttribute("href")).toBe("/");
    await click("Use another account");
    expect(await screen.findByLabelText(/^Email/)).toBeTruthy();
    expect(await services.session.getUser()).toBeNull();
  });

  it("logs in as a sample person with one click", async () => {
    const onUseSample = vi.fn();
    const form = { fields: { email: field("email"), password: field("password") }, errors: { email: undefined, password: undefined }, isBusy: false, formError: null, isPasswordVisible: false, onTogglePassword() {}, onSubmit: async () => {} };
    render(
      <LoginView
        pageRole="CUSTOMER"
        samples={[{ label: "Partner: Asha", email: "partner1@example.com", password: "Demo@1234" }]}
        onUseSample={onUseSample}
        registerHref="/register"
        forgotPasswordHref="/forgot-password"
        form={form}
      />,
    );
    await click("Partner: Asha");
    expect(onUseSample).toHaveBeenCalledWith({ email: "partner1@example.com", password: "Demo@1234" });
  });
});

describe("pages of customers", () => {
  const show = () => renderAt("/bookings", <RequireLogin skeleton="loading">secret page</RequireLogin>);

  it("open for customers", async () => {
    await services.session.login(SAMPLE);
    show();
    expect(await screen.findByText("secret page")).toBeTruthy();
  });

  it("show other roles the way to their own pages", async () => {
    await services.session.login({ ...SAMPLE, email: "partner1@example.com" });
    show();
    expect(await screen.findByText("You're logged in as Asha Verma")).toBeTruthy();
    expect(screen.queryByText("secret page")).toBeNull();
    expect(screen.getByRole("link", { name: "Go to your dashboard" }).getAttribute("href")).toBe("/providers/dashboard");
    await click("Use another account");
    await waitFor(() => expect(address()).toBe("/login?next=%2Fbookings"));
    expect(await services.session.getUser()).toBeNull();
  });
});

describe("sign up", () => {
  it("creates an account with a code", async () => {
    const register = renderAt("/register?next=%2Fcab", <Register />);
    await type(/^Full name/, "Test Person");
    await type(/^Email/, "test.person@example.com");
    await type(/^Phone number/, "5550001234");
    await type(/^Password/, "Secret123");
    await type(/^Repeat password/, "Secret123");
    await userEvent.click(screen.getByRole("checkbox"));
    await click("Sign up");
    await waitFor(() => expect(address()).toMatch(/^\/verify\?id=.+&next=%2Fcab$/));
    expect(address()).not.toContain("test.person");
    register.unmount();

    renderAt(address(), <Verify />);
    await type(/^Code/, "000000");
    await click("Finish sign-up");
    expect(await screen.findByText(/That code isn't right/)).toBeTruthy();
    await userEvent.clear(screen.getByLabelText(/^Code/));
    await type(/^Code/, "123456");
    await click("Finish sign-up");
    await waitFor(() => expect(address()).toBe("/cab"));
    expect(await services.session.getUser()).toMatchObject({ name: "Test Person" });
  });

  it("doesn't accept an email that already has an account", async () => {
    renderAt("/register", <Register />);
    await type(/^Full name/, "Test Person");
    await type(/^Email/, SAMPLE.email);
    await type(/^Phone number/, "5550001234");
    await type(/^Password/, "Secret123");
    await type(/^Repeat password/, "Secret123");
    await userEvent.click(screen.getByRole("checkbox"));
    await click("Sign up");
    expect(await screen.findByText(/already an account with this email/)).toBeTruthy();
  });

  it("explains a link without a code", () => {
    renderAt("/verify", <Verify />);
    expect(screen.getByRole("link", { name: "Go to sign up" }).getAttribute("href")).toBe("/register");
  });
});

describe("forgot password", () => {
  it("asks for the email, then for a code and a new password", async () => {
    renderAt("/forgot-password", <ForgotPassword />);
    await type(/^Email/, SAMPLE.email);
    await click("Send code");
    await screen.findByLabelText(/^New password/);
    await type(/^Code/, "123456");
    await type(/^New password/, "Secret123");
    await type(/^Repeat new password/, "Secret124");
    await click("Change password");
    expect(await screen.findByText("The passwords don't match")).toBeTruthy();
    await userEvent.clear(screen.getByLabelText(/^Repeat new password/));
    await type(/^Repeat new password/, "Secret123");
    await click("Change password");
    await waitFor(() => expect(address()).toBe("/login"));
  });
});
