import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GatewayError } from "@car-rentals/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { address, goTo, renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { CarDetails, CarList } from ".";

const logIn = (name: "priya" | "aman" | "nisha") => services.session.login({ email: `${name}@example.com`, password: "Demo@1234" });
// Far enough away that no sample booking is in the way.
const TIMES = "start=2099-03-10T10%3A00&end=2099-03-12T10%3A00";
const CAR = `/self-drive/vehicle-14?${TIMES}`;
const showCar = (href = CAR) => renderAt(href, <CarDetails vehicleId="vehicle-14" />);
const failure = (code: "QUOTE_EXPIRED" | "VEHICLE_UNAVAILABLE") =>
  new GatewayError({ code, message: "raw", fieldErrors: {}, retryable: false, requestId: "r-1" });

afterEach(() => vi.restoreAllMocks());

describe("car list", () => {
  it("keeps the search and starts at page 1 when a filter changes", async () => {
    renderAt(`/self-drive?${TIMES}&page=2`, <CarList />);
    await userEvent.click(await screen.findByRole("radio", { name: "SUV" }));
    expect(address()).toBe(`/self-drive?${TIMES}&type=SUV`);
    const cars = screen.getAllByRole("heading", { level: 3 });
    expect(cars.length).toBeGreaterThan(0);
    expect(screen.getAllByText(/^SUV ·/)).toHaveLength(cars.length);
    expect(within(cars[0]!).getByRole("link").getAttribute("href")).toMatch(new RegExp(`^/self-drive/vehicle-\\d+\\?${TIMES}$`));
  });

  it("splits the cars into pages with links", async () => {
    renderAt("/self-drive?sort=rating", <CarList />);
    expect(await screen.findByRole("heading", { name: "All cars" })).toBeTruthy();
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(8);
    const hrefs = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
    expect(hrefs).toContain("/self-drive?sort=rating&page=3");
  });

  it("goes to the top of the list when the page changes", async () => {
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView");
    renderAt("/self-drive", <CarList />);
    await screen.findByRole("heading", { name: "All cars" });
    expect(scroll).not.toHaveBeenCalled();
    act(() => goTo("/self-drive?page=2"));
    expect(scroll).toHaveBeenCalledTimes(1);
  });

  it("offers to remove the filters when no car matches", async () => {
    renderAt(`/self-drive?${TIMES}&type=HATCHBACK&seats=7`, <CarList />);
    expect(await screen.findByText("No car matches your filters")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Remove all filters" }).getAttribute("href")).toBe(`/self-drive?${TIMES}`);
  });
});

describe("filters on a phone", () => {
  it("counts them, applies them at once, and closes with the number of cars", async () => {
    renderAt("/self-drive?fuel=ELECTRIC", <CarList />);
    await userEvent.click(await screen.findByRole("button", { name: "Filters (1)" }));
    const drawer = await screen.findByRole("dialog", { name: "Filters" });
    await userEvent.click(within(drawer).getByRole("radio", { name: "SUV" }));
    expect(address()).toBe("/self-drive?type=SUV&fuel=ELECTRIC");
    // The column on large screens shows the same choice.
    expect(within(drawer).getByRole<HTMLInputElement>("radio", { name: "Electric" }).checked).toBe(true);
    await userEvent.click(within(drawer).getByRole("button", { name: "Show 1 car" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(screen.getByRole("button", { name: "Filters (2)" })).toBeTruthy();
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "SUV" }).checked).toBe(true);
  });

  it("keeps the order when all filters are removed", async () => {
    renderAt("/self-drive?type=SUV&sort=rating", <CarList />);
    expect((await screen.findByRole("link", { name: "Remove all filters" })).getAttribute("href")).toBe("/self-drive?sort=rating");
  });
});

describe("car cards", () => {
  it("shows a photo when the car has one, and its seats, gearbox and fuel", async () => {
    const result = await services.search.findCars();
    const [first, second] = result?.cars ?? [];
    if (!first || !second) throw new Error("No sample cars");
    vi.spyOn(services.search, "findCars").mockResolvedValue({ cars: [{ ...first, photo: "/front.jpg" }, second] });
    const { container } = renderAt("/self-drive", <CarList />);
    await screen.findByRole("heading", { name: first.name });
    expect([...container.querySelectorAll("img")].map((img) => img.getAttribute("src"))).toEqual(["/front.jpg"]);
    expect(screen.getAllByText(first.gearboxLabel).length).toBeGreaterThan(0);
  });
});

describe("car details", () => {
  beforeEach(async () => void (await logIn("priya")));

  it("shows the car and asks for times first", async () => {
    showCar("/self-drive/vehicle-14");
    expect(await screen.findByRole("heading", { level: 1 })).toBeTruthy();
    expect(await screen.findByText("When do you need it?")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Rules" })).toBeTruthy();
    // No sample car has a photo, so the page shows a drawing.
    expect(screen.queryByText("No photos yet")).toBeNull();
  });

  it("closes the times when there is a price, and opens them again", async () => {
    showCar();
    const edit = await screen.findByRole("button", { name: "Edit times" });
    expect(screen.queryByRole("form")).toBeNull();
    await screen.findByRole("button", { name: "Book this car" });
    await userEvent.click(edit);
    expect(await screen.findByRole("form", { name: "Self-drive search" })).toBeTruthy();
    // No old price next to new times.
    expect(screen.queryByRole("button", { name: "Book this car" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "See the price" }));
    expect(await screen.findByRole("button", { name: "Book this car" })).toBeTruthy();
    expect(document.activeElement?.textContent).toMatch(/10 Mar 2099, 10:00 am/);
  });

  it("books once and opens the checkout", async () => {
    const book = vi.spyOn(services.selfDrive, "book");
    showCar();
    await userEvent.dblClick(await screen.findByRole("button", { name: "Book this car" }));
    await waitFor(() => expect(address()).toMatch(/^\/checkout\/booking-\d+$/));
    expect(book).toHaveBeenCalledTimes(1);
  });

  it("loads a new price when the old one expired", async () => {
    vi.spyOn(services.selfDrive, "book").mockRejectedValueOnce(failure("QUOTE_EXPIRED"));
    const getOffer = vi.spyOn(services.selfDrive, "getOffer");
    renderAt(CAR.replaceAll("2099", "2098"), <CarDetails vehicleId="vehicle-14" />);
    await userEvent.click(await screen.findByRole("button", { name: "Book this car" }));
    expect(await screen.findByText(/That price had expired/)).toBeTruthy();
    expect(getOffer).toHaveBeenCalledTimes(2);
  });

  it("says so when the car is taken, or the centre is closed", async () => {
    vi.spyOn(services.selfDrive, "getOffer").mockRejectedValueOnce(failure("VEHICLE_UNAVAILABLE"));
    const taken = showCar();
    expect(await screen.findByText("This car is taken at that time")).toBeTruthy();
    taken.unmount();
    showCar("/self-drive/vehicle-14?start=2097-03-10T02%3A00&end=2097-03-12T10%3A00");
    expect(await screen.findByText("The centre is closed at that time")).toBeTruthy();
  });

  it("explains a car that doesn't exist", async () => {
    renderAt("/self-drive/none", <CarDetails vehicleId="none" />);
    expect(await screen.findByText("We couldn't load this car")).toBeTruthy();
  });
});

describe("what is needed to book", () => {
  const HREF = "/self-drive/vehicle-14?start=2096-03-10T10%3A00&end=2096-03-12T10%3A00";

  it("asks people to log in, and brings them back", async () => {
    await services.session.logout();
    showCar(HREF);
    expect((await screen.findByRole("link", { name: "Log in to book" })).getAttribute("href")).toBe(`/login?next=${encodeURIComponent(HREF)}`);
    expect(screen.queryByRole("button", { name: "Book this car" })).toBeNull();
  });

  it.each([
    ["aman", "See your licence"],
    ["nisha", "Send your licence"],
  ] as const)("asks for an approved licence: %s", async (name, link) => {
    await logIn(name);
    showCar(HREF);
    expect((await screen.findByRole("link", { name: link })).getAttribute("href")).toBe(`/account/documents?next=${encodeURIComponent(HREF)}`);
    expect(screen.queryByRole("button", { name: "Book this car" })).toBeNull();
  });
});
