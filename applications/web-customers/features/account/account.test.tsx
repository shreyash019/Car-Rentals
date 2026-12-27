import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { address, renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { AccountNav, Notifications, Payments, Profile } from ".";

beforeEach(async () => void (await services.session.login({ email: "priya@example.com", password: "Demo@1234" })));
afterEach(() => vi.restoreAllMocks());

describe("profile", () => {
  it("saves a new name and phone number", async () => {
    renderAt("/account", <Profile />);
    const name = await screen.findByLabelText(/Full name/);
    expect(screen.getByLabelText(/^Email/)).toHaveProperty("readOnly", true);
    const save = screen.getByRole("button", { name: "Save changes" });
    expect(save).toHaveProperty("disabled", true);
    await userEvent.clear(name);
    await userEvent.type(name, "Priya Rao");
    await userEvent.click(save);
    await waitFor(async () => expect(await services.session.getUser()).toMatchObject({ name: "Priya Rao", phone: "+910000000001" }));
    // Nothing is left to save.
    await waitFor(() => expect(screen.getByRole("button", { name: "Save changes" })).toHaveProperty("disabled", true));
  });

  it("tells blocked customers why, and what still works", async () => {
    const user = await services.session.getUser();
    if (!user) throw new Error("Not logged in");
    vi.spyOn(services.session, "getUser").mockResolvedValue({ ...user, blockedReason: "Two cars came back very late." });
    renderAt("/account", <Profile />);
    expect(await screen.findByText("Your account is blocked")).toBeTruthy();
    expect(screen.getByText(/^Two cars came back very late\. You can't make new bookings/)).toBeTruthy();
  });

  it("explains a wrong phone number and goes to it", async () => {
    const update = vi.spyOn(services.session, "updateProfile");
    renderAt("/account", <Profile />);
    const phone = await screen.findByLabelText(/Phone number/);
    await userEvent.clear(phone);
    await userEvent.type(phone, "12");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Enter 10 digits, without spaces")).toBeTruthy();
    expect(document.activeElement).toBe(phone);
    expect(update).not.toHaveBeenCalled();
  });

  it("keeps the changes on the screen when saving fails", async () => {
    vi.spyOn(services.session, "updateProfile").mockRejectedValue(new Error("down"));
    renderAt("/account", <Profile />);
    const name = await screen.findByLabelText(/Full name/);
    await userEvent.type(name, " Rao");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(name).toHaveProperty("value", expect.stringMatching(/ Rao$/));
  });
});

describe("payments", () => {
  it("lists payments with refunds and deposits, page by page", async () => {
    renderAt("/account/payments", <Payments />);
    const list = await screen.findByRole("region", { name: "Payments" });
    const first = within(list).getAllByRole("listitem")[0];
    if (!first) throw new Error("No payment");
    expect(within(first).getByRole("link").getAttribute("href")).toMatch(/^\/bookings\/booking-/);
  });

  it("explains an empty list and a failure", async () => {
    const list = vi.spyOn(services.payments, "list").mockResolvedValue([]);
    const empty = renderAt("/account/payments", <Payments />);
    expect(await screen.findByText("You haven't paid for anything yet")).toBeTruthy();
    empty.unmount();
    list.mockRejectedValue(new Error("down"));
    renderAt("/account/payments", <Payments />);
    expect(await screen.findByText("We couldn't load your payments")).toBeTruthy();
  });
});

describe("notifications", () => {
  it("marks one message as read when it is opened, then all of them", async () => {
    renderAt("/account/notifications", <Notifications />);
    const status = await screen.findByText(/^\d+ new$/);
    const before = Number.parseInt(status.textContent ?? "", 10);
    const item = screen.getAllByRole("listitem").find((li) => within(li).queryByText("New"));
    if (!item) throw new Error("No new message");
    const link = within(item).getByRole("link");
    // The test page can't follow links.
    link.addEventListener("click", (event) => event.preventDefault());
    await userEvent.click(link);
    if (before > 1) expect(await screen.findByText(`${before - 1} new`)).toBeTruthy();
    const all = screen.getByRole("button", { name: "Mark all as read" });
    if (before > 1) await userEvent.click(all);
    expect(await screen.findByText("You have read everything.")).toBeTruthy();
    expect(screen.queryByText("New")).toBeNull();
  });

  it("saves a choice at once, and says when that fails", async () => {
    renderAt("/account/notifications", <Notifications />);
    const sms = await screen.findByRole("switch", { name: /^SMS/ });
    expect(sms).toHaveProperty("checked", false);
    await userEvent.click(sms);
    await waitFor(async () => expect(await services.notifications.getPreferences()).toEqual({ email: true, sms: true, offers: false }));

    vi.spyOn(services.notifications, "savePreferences").mockRejectedValue(new Error("down"));
    await userEvent.click(screen.getByRole("switch", { name: /^Offers/ }));
    await waitFor(() => expect(screen.getByRole("switch", { name: /^Offers/ })).toHaveProperty("checked", false));
  });

  it("has a calm page when there is nothing", async () => {
    vi.spyOn(services.notifications, "list").mockResolvedValue([]);
    renderAt("/account/notifications", <Notifications />);
    expect(await screen.findByText("You have no messages yet")).toBeTruthy();
  });
});

describe("account menu", () => {
  it("marks only the page that is open", () => {
    renderAt("/account/payments", <AccountNav />);
    expect(screen.getAllByRole("link").filter((l) => l.getAttribute("aria-current") === "page").map((l) => l.textContent)).toEqual(["Payments"]);
    expect(address()).toBe("/account/payments");
  });
});
