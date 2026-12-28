import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { CentreDetails, Offers, Rates } from ".";

beforeEach(async () => void (await services.session.login({ email: "admin@example.com", password: "Demo@1234" })));
afterEach(() => vi.restoreAllMocks());

const type = async (field: HTMLElement, text: string) => {
  await userEvent.clear(field);
  await userEvent.type(field, text);
};

describe("prices", () => {
  it("save a new rate, and explain a wrong one", async () => {
    const save = vi.spyOn(services.adminSettings, "saveRates");
    renderAt("/pricing", <Rates />);
    const cab = within(await screen.findByRole("region", { name: "Cab" }));
    const base = within(cab.getByRole("group", { name: "Sedan" })).getByLabelText("Base fare");
    const button = screen.getByRole("button", { name: "Save prices" });
    expect(button).toHaveProperty("disabled", true);
    await type(base, "abc");
    await userEvent.click(button);
    expect(await screen.findByText("Enter an amount in rupees, like 14 or 14.50")).toBeTruthy();
    expect(document.activeElement).toBe(base);
    expect(save).not.toHaveBeenCalled();
    await type(base, "75.50");
    await userEvent.click(button);
    await waitFor(async () => expect((await services.adminSettings.getRates()).cab.SEDAN.base).toBe("75.5"));
    await waitFor(() => expect(button).toHaveProperty("disabled", true));
  });
});

describe("centres", () => {
  it("change the opening hours", async () => {
    renderAt("/centres/centre-2", <CentreDetails centreId="centre-2" />);
    const opens = await screen.findByLabelText(/^Opens at/);
    const closes = screen.getByLabelText(/^Closes at/);
    await type(closes, "06:00");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Choose a time after the opening time")).toBeTruthy();
    await type(opens, "09:30");
    await type(closes, "18:00");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(async () => expect((await services.adminSettings.getCentre("centre-2")).hours).toBe("9:30 am – 6:00 pm, every day"));
  });
});

describe("offers", () => {
  it("are created and ended", async () => {
    renderAt("/offers", <Offers />);
    await userEvent.type(await screen.findByLabelText(/^Code/), "sample10");
    await userEvent.selectOptions(screen.getByLabelText(/^For/), "CAB");
    await userEvent.type(screen.getByLabelText(/^Discount/), "20");
    await userEvent.type(screen.getByLabelText(/^At most/), "150");
    await userEvent.type(screen.getByLabelText(/^Last day/), "2099-01-31");
    await userEvent.click(screen.getByRole("button", { name: "Create offer" }));
    expect(await screen.findByText("This code was already used. Choose another one.")).toBeTruthy();
    await type(screen.getByLabelText(/^Code/), "spring20");
    await userEvent.click(screen.getByRole("button", { name: "Create offer" }));
    expect(await screen.findByRole("heading", { name: "SPRING20" })).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "End now: SPRING20" }));
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "End offer" }));
    await waitFor(() => expect(screen.queryByRole("button", { name: "End now: SPRING20" })).toBeNull());
  });
});
