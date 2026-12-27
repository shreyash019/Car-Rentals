import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { address, renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { Onboarding } from ".";

describe("sign-up of a partner", () => {
  it("goes through all steps, and sends only the name of the file", async () => {
    await services.session.logout();
    renderAt("/onboarding", <Onboarding />);
    await userEvent.click(await screen.findByRole("button", { name: "Continue" }));
    expect(await screen.findByText("Enter your full name")).toBeTruthy();
    await userEvent.type(screen.getByLabelText(/^Full name/), "Omar Aziz");
    await userEvent.type(screen.getByLabelText(/^Email/), "omar@example.com");
    await userEvent.type(screen.getByLabelText(/^Phone number/), "5550003333");
    await userEvent.type(screen.getByLabelText(/^Password/), "Demo@1234");
    await userEvent.type(screen.getByLabelText(/^Repeat password/), "Demo@1234");
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));

    await userEvent.type(await screen.findByLabelText(/^Code/), "123456");
    expect(address()).toMatch(/^\/onboarding\?id=verification-/);
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));

    await userEvent.type(await screen.findByLabelText(/^Name of the business/), "Aziz Cars");
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));
    expect(await screen.findByText("Enter the full address")).toBeTruthy();
    await userEvent.type(screen.getByLabelText(/^Address/), "9 Test Street");
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));

    const send = await screen.findByRole("button", { name: "Send for a check" });
    await userEvent.click(send);
    expect(await screen.findByText("Choose a file of up to 5 MB")).toBeTruthy();
    const field = screen.getByLabelText(/^Business registration/);
    expect(document.activeElement).toBe(field);
    const save = vi.spyOn(services.partner, "savePaper");
    await userEvent.upload(field, new File(["x"], "business.png", { type: "image/png" }));
    expect(await screen.findByText(/^Added: business\.png/)).toBeTruthy();
    expect(save).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: "PARTNER" }), "BUSINESS_REGISTRATION", "business.png");
    await vi.waitFor(() => expect(send.hasAttribute("disabled")).toBe(false));
    await userEvent.click(send);
    expect(await screen.findByRole("link", { name: "Go to your dashboard" })).toBeTruthy();
  });

  it("doesn't take the account of a customer", async () => {
    await services.session.login({ email: "priya@example.com", password: "Demo@1234" });
    renderAt("/onboarding", <Onboarding />);
    expect(await screen.findByText("You're logged in as Priya Sharma")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Continue" })).toBeNull();
  });
});
