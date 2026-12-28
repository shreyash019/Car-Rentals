import { existsSync } from "node:fs";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Footer, PhotoSlot } from ".";

vi.mock("node:fs", async (original) => {
  const fs = await original<typeof import("node:fs")>();
  const mocked = { ...fs, existsSync: vi.fn(() => false) };
  return { ...mocked, default: mocked };
});

describe("photo slot", () => {
  const slot = <PhotoSlot name="hero" sizes="100vw" fallback={<p>A drawing</p>} />;

  it("shows the drawing while there is no photo", () => {
    render(slot);
    expect(screen.getByText("A drawing")).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("shows the photo with its text once the file is there", () => {
    vi.mocked(existsSync).mockReturnValueOnce(true);
    render(slot);
    const photo = screen.getByRole<HTMLImageElement>("img", { name: "Travellers next to their car" });
    expect(decodeURIComponent(photo.src)).toContain("/images/hero.jpg");
    expect(photo.sizes).toBe("100vw");
    expect(screen.queryByText("A drawing")).toBeNull();
  });
});

it("groups all pages in the footer", () => {
  render(<Footer />);
  const links = (group: string) =>
    within(screen.getByRole("navigation", { name: group }))
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));
  expect(links("Travel")).toEqual(["/cab", "/hourly", "/self-drive", "/offers"]);
  expect(links("Prices and help")).toEqual(["/pricing", "/centres", "/help"]);
  expect(links("Legal")).toEqual(["/cancellation-policy", "/terms", "/privacy"]);
  expect(links("Partners")).toEqual(["/providers", "/login?next=%2Fproviders%2Fdashboard", "/login?next=%2Fproviders%2Fdriver"]);
  expect(screen.getByText("Need help with a booking?")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Your bookings" }).getAttribute("href")).toBe("/bookings");
});
