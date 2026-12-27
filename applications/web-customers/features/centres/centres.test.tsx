import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { CentreDetails, CentreList } from ".";

describe("centres", () => {
  it("lists every centre on the map and as a link", async () => {
    renderAt("/centres", <CentreList />);
    expect(await screen.findByRole("figure", { name: "Our centres" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Airport Centre" }).getAttribute("href")).toMatch(/^\/centres\/centre-\d$/);
    expect(screen.getByText("Open 24 hours")).toBeTruthy();
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(6);
  });

  it("shows an error with a retry that works", async () => {
    const list = vi.spyOn(services.centres, "list").mockRejectedValueOnce(new Error("offline"));
    renderAt("/centres", <CentreList />);
    await userEvent.click(await screen.findByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("figure", { name: "Our centres" })).toBeTruthy();
    list.mockRestore();
  });

  it("shows one centre with its cars", async () => {
    renderAt("/centres/centre-2", <CentreDetails centreId="centre-2" />);
    expect(await screen.findByRole("heading", { level: 1 })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Find a free car here" }).getAttribute("href")).toBe("/self-drive?centre=centre-2");
    expect(screen.getAllByRole("heading", { level: 3 }).length).toBeGreaterThan(0);
  });

  it("explains a centre that doesn't exist", async () => {
    renderAt("/centres/none", <CentreDetails centreId="none" />);
    expect(await screen.findByText("We couldn't load this centre")).toBeTruthy();
  });
});
