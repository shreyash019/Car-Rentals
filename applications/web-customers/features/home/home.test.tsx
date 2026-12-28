import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { HomeCentres, HomeOffers, HomeView, PopularCars, StartingPrice } from ".";

afterEach(() => vi.restoreAllMocks());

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

describe("starting prices", () => {
  it("shows the cheapest car of a mode", async () => {
    const { container } = renderAt("/", <StartingPrice mode="cab" />);
    expect(await screen.findByText("From")).toBeTruthy();
    expect(container.textContent).toMatch(/₹50\s*to start\+ ₹12\s*per km/);
  });

  it("leads to the prices when a mode has none, and never shows zero", async () => {
    const pricing = await services.info.getPricing();
    vi.spyOn(services.info, "getPricing").mockResolvedValueOnce({ ...pricing, selfDrive: [] });
    const { container } = renderAt("/", <StartingPrice mode="selfDrive" />);
    expect((await screen.findByRole("link", { name: "See the prices" })).getAttribute("href")).toBe("/pricing");
    expect(container.textContent).not.toContain("₹");
  });

  it("can try again after a failure", async () => {
    vi.spyOn(services.info, "getPricing").mockRejectedValueOnce(new Error("offline"));
    renderAt("/", <StartingPrice mode="hourly" />);
    await userEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(await screen.findByText("per hour")).toBeTruthy();
  });
});

describe("offers", () => {
  it("shows up to three, and says that they are samples", async () => {
    renderAt("/", <HomeOffers />);
    expect(await screen.findAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText(/codes can't be used yet/)).toBeTruthy();
  });

  it("leaves the whole part out when there is none", async () => {
    vi.spyOn(services.info, "listOffers").mockResolvedValueOnce([]);
    renderAt("/", <HomeOffers />);
    await waitFor(() => expect(screen.queryByRole("heading", { name: "Offers" })).toBeNull());
  });
});

describe("centres", () => {
  it("shows a few with their hours, and leads to all of them", async () => {
    const { centres } = await services.centres.list();
    renderAt("/", <HomeCentres />);
    const shown = await screen.findAllByRole("listitem");
    expect(shown).toHaveLength(4);
    expect(within(shown[0]!).getByRole("link", { name: centres[0]!.name }).getAttribute("href")).toBe(`/centres/${centres[0]!.id}`);
    expect(screen.getByRole("link", { name: `See all ${centres.length} centres` }).getAttribute("href")).toBe("/centres");
  });

  it("shows an error with a retry", async () => {
    vi.spyOn(services.centres, "list").mockRejectedValueOnce(new Error("offline"));
    renderAt("/", <HomeCentres />);
    expect(await screen.findByText("We couldn't load the centres")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });
});

describe("home page", () => {
  const nothing = { cab: null, hourly: null, selfDrive: null };
  const showPage = () =>
    render(<HomeView search={null} popularCars={null} prices={nothing} offers={null} centres={null} questions={null} photos={{ ...nothing, hero: null, partner: null }} />);

  it("links to the three services and the partner site", () => {
    showPage();
    const href = (name: string) => screen.getByRole("link", { name }).getAttribute("href");
    expect([href("Cab"), href("Hourly"), href("Self-drive")]).toEqual(["/cab", "/hourly", "/self-drive"]);
    expect(href("List your cars")).toBe("/providers");
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("compares the services in a table", () => {
    showPage();
    const table = screen.getByRole("table", { name: "Cab, hourly and self-drive compared" });
    expect(within(table).getByRole("row", { name: "Licence Not needed Not needed Needed before you book" })).toBeTruthy();
  });
});
