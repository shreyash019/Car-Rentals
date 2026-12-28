import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderAt } from "@car-rentals/web-kit/testing";
import { Dashboard } from "@/features/dashboard";
import { services } from "@/lib/services";
import { DriverEarnings, DriverMoney, Earnings } from ".";

const logIn = (email: string) => services.session.login({ email, password: "Demo@1234" });
const money = async () => within(await screen.findByRole("region", { name: "Money" }));

describe("money of a partner", () => {
  beforeEach(async () => void (await logIn("partner1@example.com")));

  it("shows what is earned, to pay and pending, and who gets what", async () => {
    renderAt("/earnings", <Earnings />);
    const cards = await money();
    for (const label of ["Earned so far", "You pay to drivers", "Pending"]) expect(cards.getByText(label)).toBeTruthy();
    const split = within(screen.getByRole("list", { name: "Where the money goes" }));
    for (const label of ["You keep", "Your drivers", "Platform fee"]) expect(split.getByText(label)).toBeTruthy();
    // 8 weeks and the row with the names.
    expect(within(screen.getByRole("table", { name: "Earned in the last 8 weeks" })).getAllByRole("row")).toHaveLength(9);
    const drivers = within(screen.getByRole("table", { name: "Pay for your drivers" }));
    expect(drivers.getByText("Arjun Das")).toBeTruthy();
  });

  it("is on the dashboard too, with a link to everything", async () => {
    renderAt("/dashboard", <Dashboard />);
    await money();
    expect(screen.getByRole("link", { name: "See all earnings" }).getAttribute("href")).toBe("/earnings");
    expect(screen.queryByText("Where the money goes")).toBeNull();
  });
});

describe("money of a driver", () => {
  beforeEach(async () => void (await logIn("arjun@example.com")));

  it("has nothing to pay", async () => {
    renderAt("/driver/earnings", <DriverEarnings />);
    const cards = await money();
    expect(cards.getByText("Earned so far")).toBeTruthy();
    expect(cards.getByText("Pending")).toBeTruthy();
    expect(cards.queryByText(/pay to/)).toBeNull();
    expect(screen.queryByRole("table", { name: "Pay for your drivers" })).toBeNull();
  });

  it("offers a retry when it doesn't load", async () => {
    vi.spyOn(services.driverTrips, "getEarnings").mockRejectedValue(new Error("offline"));
    renderAt("/driver", <DriverMoney />);
    expect(await screen.findByText("We couldn't load your earnings")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });
});
