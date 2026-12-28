import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { HomeView, PopularCars } from ".";

describe("popular cars", () => {
  it("shows one car of each type with seats, price and a link", async () => {
    renderAt("/", <PopularCars />);
    expect(screen.getByText("Loading…")).toBeTruthy();
    const cars = await screen.findAllByRole("listitem");
    expect(cars).toHaveLength(4);
    ["Hatchback", "Sedan", "SUV", "Premium"].forEach((type, i) => expect(within(cars[i]!).getByText(type)).toBeTruthy());
    expect(within(cars[0]!).getByText(/seats/)).toBeTruthy();
    expect(within(cars[0]!).getByText("/day")).toBeTruthy();
    expect(within(cars[0]!).getByRole("link").getAttribute("href")).toMatch(/^\/self-drive\/.+/);
  });

  it("says what to do when there is no car", async () => {
    const load = vi.spyOn(services.search, "findPopularCars").mockResolvedValueOnce([]);
    renderAt("/", <PopularCars />);
    expect(await screen.findByText("No cars to show right now")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Find a cab" }).getAttribute("href")).toBe("/cab");
    load.mockRestore();
  });

  it("shows an error with a retry that works", async () => {
    const load = vi.spyOn(services.search, "findPopularCars").mockRejectedValueOnce(new Error("offline"));
    renderAt("/", <PopularCars />);
    expect(await screen.findByText("We couldn't load the cars")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findAllByRole("listitem")).toHaveLength(4);
    load.mockRestore();
  });
});

it("links to the three services and the partner site", () => {
  render(<HomeView search={null} popularCars={null} photos={{ hero: null, cab: null, hourly: null, selfDrive: null, partner: null }} />);
  const href = (name: string) => screen.getByRole("link", { name }).getAttribute("href");
  expect([href("Cab"), href("Hourly"), href("Self-drive")]).toEqual(["/cab", "/hourly", "/self-drive"]);
  expect(href("List your cars")).toBe("/providers");
  expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
});
