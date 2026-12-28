import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderAt } from "@car-rentals/web-kit/testing";
import ErrorPage from "@/app/error";
import { services } from "@/lib/services";
import { CancellationPolicy, CommonQuestions, Help, Offers, Pricing, PrivacyPolicy, Terms } from ".";

afterEach(() => vi.restoreAllMocks());

describe("information pages", () => {
  it("show prices without login", async () => {
    await services.session.logout();
    renderAt("/pricing", <Pricing />);
    const cab = await screen.findByRole("table", { name: "Cab prices" });
    expect(within(cab).getByRole("row", { name: /Sedan/ }).textContent).toMatch(/₹60.*₹14/);
    expect(screen.getByText(/deposit of ₹5,000\. We keep 2% of it/)).toBeTruthy();
  });

  it("say that the offers are samples", async () => {
    renderAt("/offers", <Offers />);
    expect(await screen.findByText(/can't be used yet/)).toBeTruthy();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("explain a failure and an empty list", async () => {
    vi.spyOn(services.info, "getPricing").mockRejectedValue(new Error("down"));
    const failed = renderAt("/pricing", <Pricing />);
    expect(await screen.findByText("We couldn't load the prices")).toBeTruthy();
    failed.unmount();
    vi.spyOn(services.info, "listOffers").mockResolvedValue([]);
    renderAt("/offers", <Offers />);
    expect(await screen.findByText("There are no offers right now")).toBeTruthy();
  });

  it.each([
    ["Terms & Conditions", <Terms key="t" />],
    ["Privacy Policy", <PrivacyPolicy key="p" />],
    ["Cancellation policy", <CancellationPolicy key="c" />],
  ])("mark %s as a sample", (title, page) => {
    renderAt("/", page);
    expect(screen.getByRole("heading", { level: 1, name: title })).toBeTruthy();
    expect(screen.getByText("This is a sample")).toBeTruthy();
  });

  it("answer questions and lead to more", () => {
    renderAt("/help", <Help />);
    expect(screen.getByText("What if no driver is free?")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Cancellation policy" }).getAttribute("href")).toBe("/cancellation-policy");
  });
});

it("repeats the common questions on the home page", () => {
  const { container } = renderAt("/", <CommonQuestions />);
  expect(container.querySelectorAll("details")).toHaveLength(5);
  expect(screen.getByText("When do I pay for a cab?")).toBeTruthy();
});

describe("unexpected error", () => {
  it("offers to try again, without technical words", async () => {
    const retry = vi.fn();
    renderAt("/", <ErrorPage error={new Error("secret detail")} retry={retry} />);
    expect(screen.queryByText(/secret detail/)).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledOnce();
  });
});
