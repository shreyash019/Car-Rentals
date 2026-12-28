import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppHeader } from "./app-shell";
import { CarIllustration, CarScene, type CarType } from "./car-illustration";
import { Logo } from "./logo";

const TYPES: CarType[] = ["HATCHBACK", "SEDAN", "SUV", "PREMIUM"];

describe("logo", () => {
  it("shows the name as real text, and as a label when only the mark is there", () => {
    const { container, rerender } = render(<Logo />);
    expect(screen.getByText("Car Rentals")).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
    expect(container.querySelector("img")).toBeNull();
    rerender(<Logo variant="mark" />);
    expect(screen.getByRole("img", { name: "Car Rentals" })).toBeTruthy();
  });
});

describe("car drawings", () => {
  it("has a different drawing for each type", () => {
    const drawings = TYPES.map((type) => render(<CarIllustration type={type} />).container.innerHTML);
    expect(new Set(drawings).size).toBe(4);
  });

  it("is hidden from screen readers without a label", () => {
    const { rerender } = render(<CarIllustration type="SUV" />);
    expect(screen.queryByRole("img")).toBeNull();
    rerender(<CarIllustration type="SUV" label="Grey SUV" />);
    expect(screen.getByRole("img", { name: "Grey SUV" })).toBeTruthy();
  });

  it("puts the car in the city or at a house", () => {
    const city = render(<CarScene type="SUV" />).container.innerHTML;
    const home = render(<CarScene type="SUV" place="home" />).container.innerHTML;
    expect(city).not.toBe(home);
  });
});

describe("AppHeader", () => {
  it.each(["start", "end"] as const)("shows the links once with navAlign=%s", (navAlign) => {
    render(<AppHeader navAlign={navAlign} nav={<a href="/cab">Cab</a>} actions={null} />);
    expect(screen.getAllByRole("link", { name: "Cab" })).toHaveLength(1);
  });
});
