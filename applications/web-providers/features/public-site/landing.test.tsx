import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { LandingView } from ".";

it("ends with a footer that leads to the logins, the rules and the customer site", () => {
  const { container } = render(<LandingView />);
  const footer = within(screen.getByRole("contentinfo"));
  const href = (name: string) => footer.getByRole("link", { name }).getAttribute("href");
  expect(container.querySelector(href("How it works") ?? "")?.textContent).toContain("Get checked");
  expect(href("Partner log in")).toBe("/login?next=%2Fproviders%2Fdashboard");
  expect(href("Driver log in")).toBe("/login?next=%2Fproviders%2Fdriver");
  expect(href("Terms")).toBe("/terms");
  expect(href("Privacy")).toBe("/privacy");
  expect(href("Customer site")).toBe("/");
});
