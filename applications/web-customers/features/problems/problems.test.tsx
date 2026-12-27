import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { address, renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { Problem, ProblemList, ReportProblem } from ".";

beforeEach(async () => void (await services.session.login({ email: "priya@example.com", password: "Demo@1234" })));
afterEach(() => vi.restoreAllMocks());

describe("reporting a problem", () => {
  it("starts from a booking, and opens the problem afterwards", async () => {
    renderAt("/account/problems/new?booking=booking-6", <ReportProblem />);
    expect(screen.getByRole("link", { name: "booking-6" }).getAttribute("href")).toBe("/bookings/booking-6");
    expect(screen.getByLabelText(/What is it about/)).toHaveProperty("value", "BOOKING");
    await userEvent.type(screen.getByLabelText(/What happened/), "The driver took a much longer way.");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    await expect.poll(address, { timeout: 5000 }).toMatch(/^\/account\/problems\/problem-/);
    expect((await services.support.list())[0]).toMatchObject({ bookingId: "booking-6", problem: "The driver took a much longer way." });
  });

  it("explains what is missing, and goes there", async () => {
    const report = vi.spyOn(services.support, "report");
    renderAt("/account/problems/new", <ReportProblem />);
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText("Choose what it is about")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText(/What is it about/));
    expect(report).not.toHaveBeenCalled();
  });

  it("keeps the text when sending fails", async () => {
    vi.spyOn(services.support, "report").mockRejectedValue(new Error("down"));
    renderAt("/account/problems/new", <ReportProblem />);
    await userEvent.selectOptions(screen.getByLabelText(/What is it about/), "CAR");
    await userEvent.type(screen.getByLabelText(/What happened/), "The car was very dirty.");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByLabelText(/What happened/)).toHaveProperty("value", "The car was very dirty.");
  });
});

describe("answers", () => {
  it("can be answered, and the problem closed", async () => {
    renderAt("/account/problems/problem-1", <Problem problemId="problem-1" />);
    expect(await screen.findByText(/The driver has found it/)).toBeTruthy();
    await userEvent.type(screen.getByLabelText("Write back"), "Thank you!");
    await userEvent.click(screen.getByRole("button", { name: "Send" }));
    expect(await screen.findByText("Waiting for an answer")).toBeTruthy();
    await waitFor(() => expect(screen.getByLabelText("Write back")).toHaveProperty("value", ""));
    await userEvent.click(screen.getByRole("button", { name: "My problem is solved" }));
    expect(await screen.findByText("This problem is closed.")).toBeTruthy();
    expect(screen.queryByLabelText("Write back")).toBeNull();
  });

  it("explain an empty list and a problem of someone else", async () => {
    vi.spyOn(services.support, "list").mockResolvedValue([]);
    const list = renderAt("/account/problems", <ProblemList />);
    expect(await screen.findByText("You haven't reported a problem")).toBeTruthy();
    list.unmount();
    renderAt("/account/problems/problem-2", <Problem problemId="problem-2" />);
    expect(await screen.findByText("We couldn't load this problem")).toBeTruthy();
  });
});
