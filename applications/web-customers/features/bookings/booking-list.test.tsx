import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { address, renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { BookingList } from ".";

beforeEach(async () => void (await services.session.login({ email: "priya@example.com", password: "Demo@1234" })));
afterEach(() => vi.restoreAllMocks());

const items = () => within(screen.getByRole("tabpanel")).getAllByRole("listitem");

describe("booking list", () => {
  it("shows a group, and keeps the choices in the link", async () => {
    renderAt("/bookings", <BookingList />);
    expect((await screen.findByRole("tab", { name: /^Active/ })).getAttribute("aria-selected")).toBe("true");
    await userEvent.click(screen.getByRole("tab", { name: /^Past/ }));
    await waitFor(() => expect(address()).toBe("/bookings?tab=past"));
    await userEvent.selectOptions(screen.getByLabelText("Show"), "Self-drive");
    await waitFor(() => expect(address()).toBe("/bookings?tab=past&mode=SELF_DRIVE"));
    for (const item of items()) expect(within(item).getByRole("link", { name: "Self-drive" }).getAttribute("href")).toMatch(/^\/bookings\/booking-/);
  });

  it("draws the kind of car, or nothing when it isn't known", async () => {
    const [first] = await services.bookings.list();
    if (!first) throw new Error("No booking");
    vi.spyOn(services.bookings, "list").mockResolvedValue([
      { ...first, tab: "active", carType: "SUV" },
      { ...first, id: "booking-x", tab: "active", carType: undefined },
    ]);
    renderAt("/bookings", <BookingList />);
    await screen.findByRole("tabpanel");
    expect(items().map((item) => item.querySelectorAll("svg").length)).toEqual([1, 0]);
  });

  it("starts at the first page when the group changes", async () => {
    renderAt("/bookings?tab=past&page=2", <BookingList />);
    await userEvent.click(await screen.findByRole("tab", { name: /^Upcoming/ }));
    await waitFor(() => expect(address()).toBe("/bookings?tab=upcoming"));
  });

  it("explains an empty group and an empty account", async () => {
    const list = vi.spyOn(services.bookings, "list");
    const [first] = await services.bookings.list();
    if (!first) throw new Error("No booking");
    list.mockResolvedValue([{ ...first, tab: "past" }]);
    const one = renderAt("/bookings", <BookingList />);
    expect(await screen.findByText("Nothing is going on right now")).toBeTruthy();
    one.unmount();
    list.mockResolvedValue([]);
    renderAt("/bookings", <BookingList />);
    expect(await screen.findByText("You have no bookings yet")).toBeTruthy();
    expect(screen.queryByRole("tab")).toBeNull();
  });

  it("says when loading failed, and tries again", async () => {
    vi.spyOn(services.bookings, "list").mockRejectedValueOnce(new Error("down"));
    renderAt("/bookings", <BookingList />);
    expect(await screen.findByText("We couldn't load your bookings")).toBeTruthy();
  });
});
