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

describe("moving cars", () => {
  it("drives in only when it is asked to, and every wheel can turn", () => {
    const { container, rerender } = render(<CarScene type="SEDAN" />);
    expect(container.querySelector(".fx-car-drive-in")).toBeNull();
    rerender(<CarScene type="SEDAN" drive />);
    expect(container.querySelectorAll(".fx-car-drive-in [data-car-wheel]")).toHaveLength(2);
  });
});

describe("AppHeader", () => {
  it("has the color of its area", () => {
    const { container, rerender } = render(<AppHeader area="driver" actions={null} />);
    expect(container.querySelector("header")?.className).toContain("area-driver");
    rerender(<AppHeader actions={null} />);
    expect(container.querySelector("header")?.className).not.toContain("area-");
  });

  it("fills the whole header with that color, and has one for customers too", () => {
    const { container, rerender } = render(<AppHeader variant="bar" area="driver" actions={null} />);
    expect(container.querySelector("header")?.className).toContain("bar-driver");
    rerender(<AppHeader variant="bar" actions={null} />);
    expect(container.querySelector("header")?.className).toContain("bar-customer");
  });

  it.each(["start", "end"] as const)("shows the links once with navAlign=%s", (navAlign) => {
    render(<AppHeader navAlign={navAlign} nav={<a href="/cab">Cab</a>} actions={null} />);
    expect(screen.getAllByRole("link", { name: "Cab" })).toHaveLength(1);
  });
});
