import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { Combobox } from "../index";
import { searchItems } from "./search-items";

const PLACES = [
  { id: "1", label: "Hotel Khan", description: "Hotel in Karol Bagh, Central Delhi" },
  { id: "2", label: "Khan Market", description: "Central Delhi" },
  { id: "3", label: "Sector-29", description: "Area in Gurugram" },
  { id: "4", label: "Café Sector 29", description: "Mall in Noida" },
];
const find = (text: string) => searchItems(PLACES, text).map((p) => p.id);

describe("search", () => {
  it("puts the names that begin with the text first", () => {
    expect(find("khan")).toEqual(["2", "1"]);
    expect(find("")).toEqual(["1", "2", "3", "4"]);
    expect(find("xyz")).toEqual([]);
  });

  it("ignores signs and accents, and looks for every word in the description too", () => {
    expect(find("sector 29")).toEqual(["3", "4"]);
    expect(find("29 gurugram")).toEqual(["3"]);
    expect(find("cafe")).toEqual(["4"]);
  });
});

describe("Combobox with a long list", () => {
  const MANY = Array.from({ length: 3000 }, (_, i) => ({ id: `p${i}`, label: `Place ${i}` }));

  function Field() {
    const [value, setValue] = useState("p2500");
    return (
      <>
        <Combobox label="Pickup" items={MANY} selectedKey={value} onSelectionChange={(key) => setValue(`${key ?? ""}`)} menuTrigger="focus" />
        <button onClick={() => setValue("p2700")}>Other</button>
      </>
    );
  }
  const input = () => screen.getByRole<HTMLInputElement>("combobox", { name: "Pickup" });

  it("shows the chosen name, a short list, and finds the rest by typing", async () => {
    render(<Field />);
    expect(input().value).toBe("Place 2500");
    await userEvent.click(input());
    expect(within(screen.getByRole("listbox")).getAllByRole("option").length).toBeLessThanOrEqual(51);
    expect(screen.getByText("Type more to find the others.")).toBeTruthy();

    await userEvent.clear(input());
    await userEvent.type(input(), "place 2999");
    await userEvent.click(screen.getByRole("option", { name: "Place 2999" }));
    expect(input().value).toBe("Place 2999");
  });

  it("follows a value that changes from outside", async () => {
    render(<Field />);
    await userEvent.click(screen.getByRole("button", { name: "Other" }));
    expect(input().value).toBe("Place 2700");
  });
});
