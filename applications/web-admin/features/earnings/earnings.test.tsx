import { screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { renderAt } from "@car-rentals/web-kit/testing";
import { Overview } from "@/features/overview";
import { services } from "@/lib/services";
import { PlatformEarnings } from ".";

beforeEach(async () => void (await services.session.login({ email: "admin@example.com", password: "Demo@1234" })));

it("shows the platform's own money apart from what belongs to others", async () => {
  renderAt("/earnings", <PlatformEarnings />);
  const cards = within(await screen.findByRole("region", { name: "Money" }));
  for (const label of ["Earned so far", "We have to pay", "Pending", "Deposits held"]) expect(cards.getByText(label)).toBeTruthy();
  expect(cards.getByText(/^Not our money/)).toBeTruthy();
  const split = within(screen.getByRole("list", { name: "Where the money goes" }));
  expect(split.getAllByRole("listitem")).toHaveLength(4);
  expect(within(screen.getByRole("table", { name: "Payouts to partners" })).getByText("Blue Lotus Cars")).toBeTruthy();
  expect(screen.getByText(/We keep 20% of each price/)).toBeTruthy();
});

it("is on the overview too", async () => {
  renderAt("/", <Overview />);
  expect((await screen.findByRole("link", { name: "See all earnings" })).getAttribute("href")).toBe("/earnings");
});

it("offers a retry when it doesn't load", async () => {
  vi.spyOn(services.adminBookings, "getEarnings").mockRejectedValue(new Error("offline"));
  renderAt("/earnings", <PlatformEarnings />);
  expect(await screen.findByText("We couldn't load the earnings")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
});
