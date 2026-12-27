import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GatewayError } from "@car-rentals/core";
import { address, renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { CarCalendar, CarDetails, CarForm, CarList } from ".";

const logIn = (email: string) => services.session.login({ email, password: "Demo@1234" });
beforeEach(async () => void (await logIn("partner1@example.com")));
afterEach(() => vi.restoreAllMocks());

async function fillCar(plate: string) {
  await userEvent.type(await screen.findByLabelText(/^Make and model/), "Honda Amaze");
  await userEvent.type(screen.getByLabelText(/^Number plate/), plate);
  for (const [label, option] of [["Type", "Sedan"], ["Seats", "5"], ["Gearbox", "Manual"], ["Fuel", "Petrol"], ["Centre", "Airport Centre"]] as const) {
    await userEvent.selectOptions(screen.getByLabelText(new RegExp(`^${label}`)), option);
  }
  const year = screen.getByLabelText<HTMLSelectElement>(/^Year/);
  await userEvent.selectOptions(year, year.options[1]?.value ?? "");
  await userEvent.type(screen.getByLabelText(/^Self-drive price/), "1400");
}

describe("cars of a partner", () => {
  it("lists them with their state", async () => {
    renderAt("/vehicles", <CarList />);
    expect((await screen.findByRole("link", { name: "Skoda Slavia" })).getAttribute("href")).toBe("/vehicles/vehicle-9");
    expect(screen.getAllByText("Approved")).toHaveLength(5);
  });

  it("helps a partner without cars", async () => {
    await logIn("partner5@example.com");
    renderAt("/vehicles", <CarList />);
    expect(await screen.findByText("You have no cars yet")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Add a car" }).getAttribute("href")).toBe("/vehicles/new");
  });

  it("checks the form, and explains a number plate that is used", async () => {
    renderAt("/vehicles/new", <CarForm />);
    await userEvent.click(await screen.findByRole("button", { name: "Add car" }));
    expect(await screen.findByText("Enter the number plate")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText(/^Make and model/));

    await fillCar("xx 00 cr 0001");
    await userEvent.click(screen.getByRole("button", { name: "Add car" }));
    expect(await screen.findByText("A car with this number plate is already in the system.")).toBeTruthy();
    const plate = screen.getByLabelText(/^Number plate/);
    await userEvent.clear(plate);
    await userEvent.type(plate, "xx 00  zz 0009");
    await userEvent.click(screen.getByRole("button", { name: "Add car" }));
    await waitFor(() => expect(address()).toMatch(/^\/vehicles\/vehicle-\d+$/), { timeout: 4000 });
    const added = await services.partnerCars.get(address().split("/").at(-1) ?? "");
    expect(added).toMatchObject({ plate: "XX 00 ZZ 0009", dailyRate: 1400, check: { state: { label: "Not sent yet" } } });
  });

  it("changes only the price of an approved car", async () => {
    renderAt("/vehicles/vehicle-5", <CarDetails vehicleId="vehicle-5" />);
    await userEvent.click(await screen.findByRole("button", { name: "Change price" }));
    const price = await screen.findByLabelText<HTMLInputElement>(/^Self-drive price/);
    expect(price.value).toBe("850");
    expect(screen.queryByLabelText(/^Number plate/)).toBeNull();
    await userEvent.clear(price);
    await userEvent.type(price, "50");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Choose a price from ₹100 to ₹1,00,000")).toBeTruthy();
    await userEvent.clear(price);
    await userEvent.type(price, "950");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("button", { name: "Change price" })).toBeTruthy();
    expect((await services.partnerCars.get("vehicle-5")).dailyRate).toBe(950);
  });

  it("doesn't show the car of another partner", async () => {
    renderAt("/vehicles/vehicle-2", <CarDetails vehicleId="vehicle-2" />);
    expect(await screen.findByText("We couldn't load this car")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("frees blocked days, and explains days that were just booked", async () => {
    renderAt("/vehicles/vehicle-9/availability", <CarCalendar vehicleId="vehicle-9" />);
    expect((await screen.findByRole<HTMLButtonElement>("button", { name: "Block these days" })).disabled).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: /^Free \d/ }));
    expect(await screen.findByText("You haven't blocked any days.")).toBeTruthy();

    // The calendar has a second "Next" for screen readers.
    await userEvent.click(screen.getAllByRole("button", { name: "Next" })[0] ?? document.body);
    const days = screen.getAllByRole("button", { name: /\b(20)\d\d/ }).filter((d) => d.getAttribute("aria-disabled") !== "true" && !d.hasAttribute("data-outside-month"));
    // Someone books in the meantime.
    vi.spyOn(services.partnerCars, "block").mockRejectedValue(new GatewayError({ code: "DATES_UNAVAILABLE", message: "x", fieldErrors: {}, retryable: false, requestId: "r" }));
    await userEvent.click(days[9] ?? document.body);
    await userEvent.click(days[10] ?? document.body);
    await userEvent.click(screen.getByRole("button", { name: "Block these days" }));
    expect(await screen.findByText(/booked or blocked on some of these days/)).toBeTruthy();
  });
});
