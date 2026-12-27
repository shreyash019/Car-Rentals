import { screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { renderAt } from "@car-rentals/web-kit/testing";
import { Documents, Settings } from "@/features/business";
import { Earnings } from "@/features/earnings";
import { services } from "@/lib/services";
import { Dashboard } from ".";

const logIn = (email: string) => services.session.login({ email, password: "Demo@1234" });
beforeEach(async () => void (await logIn("partner1@example.com")));

describe("overview pages", () => {
  it("show what is late and what runs today", async () => {
    renderAt("/dashboard", <Dashboard />);
    expect(await screen.findByText("Maruti Swift is late")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Open booking" }).getAttribute("href")).toMatch(/^\/bookings\/booking-/);
    expect(screen.getByText("5 of 5")).toBeTruthy();
  });

  it("tell a new partner what to do", async () => {
    await logIn("partner5@example.com");
    renderAt("/dashboard", <Dashboard />);
    expect(await screen.findByText("Coastal Drives: We're checking your business")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Add a car" }).getAttribute("href")).toBe("/vehicles/new");
    expect(screen.getByText("Nothing is planned for today")).toBeTruthy();
  });

  it("show earnings with the part of the platform", async () => {
    const earnings = renderAt("/earnings", <Earnings />);
    expect(await screen.findByText(/The platform keeps 20%/)).toBeTruthy();
    expect(screen.getByRole("table", { name: "Payouts" })).toBeTruthy();
    earnings.unmount();
    await logIn("partner5@example.com");
    renderAt("/earnings", <Earnings />);
    expect(await screen.findByText("You haven't earned anything yet")).toBeTruthy();
  });

  it("show all papers, and settings with a fixed name", async () => {
    const papers = renderAt("/documents", <Documents />);
    expect(await screen.findByText("Your business is approved")).toBeTruthy();
    expect((await screen.findByRole("link", { name: "Fatima Noor" })).getAttribute("href")).toBe("/drivers/driver-13");
    papers.unmount();
    renderAt("/settings", <Settings />);
    (await screen.findByRole("button", { name: "Change details" })).click();
    expect((await screen.findByLabelText<HTMLInputElement>(/^Name of the business/)).readOnly).toBe(true);
  });
});
