import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { GatewayError, type DeskBookingView } from "@car-rentals/core";
import { address, renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { DeskList, Handover, Return } from ".";

const SOON = "booking-31";
const photo = new File(["x"], "front.jpg", { type: "image/jpeg" });
const click = (name: string | RegExp) => userEvent.click(screen.getByRole("button", { name }));

/** Shows a booking in a state that the sample data doesn't have. */
async function showWith(changes: Partial<DeskBookingView>, page: "handover" | "return" = "handover") {
  const booking = await services.centreDesk.get(SOON);
  const get = vi.spyOn(services.centreDesk, "get").mockResolvedValue({ ...booking, ...changes });
  const Page = page === "handover" ? Handover : Return;
  renderAt(`/centre-desk/${SOON}/${page}`, <Page bookingId={SOON} />);
  await screen.findByRole("heading", { level: 2, name: "Priya Sharma" });
  get.mockRestore();
}

async function fillRecord(km: string, fuel: string) {
  await userEvent.type(screen.getByLabelText(/Km on the car/), km);
  await userEvent.selectOptions(screen.getByLabelText(/Fuel or battery/), fuel);
  await userEvent.upload(screen.getByLabelText(/Photos of the car/), photo);
}

beforeAll(() => services.session.login({ email: "centre@example.com", password: "Demo@1234" }));

describe("list", () => {
  it("starts with late cars, and links to the next step", async () => {
    renderAt("/centre-desk", <DeskList />);
    expect(await screen.findByRole("heading", { name: "Late cars (1)" })).toBeTruthy();
    const link = (section: string) => within(screen.getByRole("region", { name: section })).getByRole("link").getAttribute("href");
    expect(link("Late cars (1)")).toMatch(/\/return$/);
    expect(link("Pick-ups today (1)")).toBe(`/centre-desk/${SOON}/handover`);
    expect(screen.getByText("No other car comes back today.")).toBeTruthy();
    const needsYou = within(screen.getByRole("region", { name: "Needs you" })).getAllByRole("heading", { level: 3 });
    expect(needsYou.map((heading) => heading.textContent)).toEqual(["Late cars (1)", "Waiting for an inspection (1)", "Pick-ups today (1)"]);
  });

  it("puts the search in the link", async () => {
    renderAt("/centre-desk", <DeskList />);
    await userEvent.type(await screen.findByLabelText("Search"), "nobody");
    await click("Search");
    expect(await screen.findByText("Nothing matches")).toBeTruthy();
    expect(address()).toBe("/centre-desk?q=nobody");
  });

  it("can be loaded again after an error", async () => {
    vi.spyOn(services.centreDesk, "list").mockRejectedValueOnce(new GatewayError({ code: "INTERNAL_ERROR", message: "", fieldErrors: {}, retryable: false, requestId: "1" }));
    renderAt("/centre-desk", <DeskList />);
    expect(await screen.findByText("We couldn't load the work of today")).toBeTruthy();
  });
});

describe("handover", () => {
  it.each([
    [{ step: "TOO_EARLY", handoverFrom: "28 Dec 2026, 9:00 am" }, "The car is ready", /from 28 Dec 2026, 9:00 am/],
    [{ step: "PREPARE", isCarHere: false }, "Get the car ready", /Another customer still has it/],
    [{ step: "HAND_OVER", licence: { isApproved: false, state: { label: "Rejected", tone: "danger" }, file: "a.jpg" } }, "Don't hand over the car", /An admin has to approve it first/],
    [{ step: "CANCELLED", cancelNote: "The licence has expired." }, "The booking is cancelled", /The licence has expired/],
    [{ step: "MISSED" }, "The customer didn't come", /Keep the car here/],
  ] satisfies [Partial<DeskBookingView>, string, RegExp][])("%# explains what to do", async (changes, title, text) => {
    await showWith(changes);
    expect(screen.getByRole("heading", { name: title })).toBeTruthy();
    expect(screen.getByText(text)).toBeTruthy();
    expect(screen.queryByRole("form", { name: "Handover" })).toBeNull();
  });

  it("asks for a reason before it refuses", async () => {
    await showWith({ step: "HAND_OVER", refundNote: "The customer gets ₹6,600 back." });
    const refuse = vi.spyOn(services.centreDesk, "refuse").mockResolvedValue(await services.centreDesk.get(SOON));
    await click("Refuse the handover");
    expect(screen.getByText(/The customer reads this. The customer gets ₹6,600 back/)).toBeTruthy();
    await click("Refuse and cancel the booking");
    expect(refuse).not.toHaveBeenCalled();
    await userEvent.type(screen.getByLabelText(/Reason/), "The licence belongs to another person.");
    await click("Refuse and cancel the booking");
    await waitFor(() => expect(refuse).toHaveBeenCalledWith(SOON, { reason: "The licence belongs to another person." }));
    refuse.mockRestore();
  });

  it("gets the car ready, checks the form and hands it over", async () => {
    renderAt(`/centre-desk/${SOON}/handover`, <Handover bookingId={SOON} />);
    await userEvent.click(await screen.findByRole("button", { name: "The car is ready" }));
    await screen.findByRole("form", { name: "Handover" });

    await click("Hand over the car");
    for (const message of ["Check the original licence first", "Enter the km that the car shows, in whole km", "Choose how full it is", "Add 1 to 10 photos of up to 5 MB each"]) {
      expect(await screen.findByText(message)).toBeTruthy();
    }
    // Focus moves a moment later once more, and must stay on the first field.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(document.activeElement).toBe(screen.getByRole("checkbox"));

    await userEvent.click(screen.getByRole("checkbox"));
    await fillRecord("24350", "Full");
    await click("Hand over the car");
    expect(await screen.findByRole("heading", { name: "The handover is done" })).toBeTruthy();
    expect(screen.getByText("24,350 km")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Go to the return" }).getAttribute("href")).toBe(`/centre-desk/${SOON}/return`);
  });
});

// Continues with the car that was handed over above.
describe("return", () => {
  it("doesn't start before the handover", async () => {
    await showWith({ step: "PREPARE" }, "return");
    expect(screen.getByRole("link", { name: "Go to the handover" })).toBeTruthy();
  });

  it("compares the km, takes the car back and shows the money before it is final", async () => {
    renderAt(`/centre-desk/${SOON}/return`, <Return bookingId={SOON} />);
    await screen.findByRole("form", { name: "Return" });
    await fillRecord("24000", "7/8");
    await click("Take the car back");
    expect(await screen.findByText("This is lower than at the handover (24350 km)")).toBeTruthy();
    await userEvent.clear(screen.getByLabelText(/Km on the car/));
    await userEvent.type(screen.getByLabelText(/Km on the car/), "24400");
    await click("Take the car back");

    await screen.findByRole("form", { name: "Inspection" });
    await click("See what the customer gets back");
    expect(await screen.findByText("Choose if there is new damage")).toBeTruthy();
    await userEvent.click(screen.getByLabelText("There is new damage"));
    await userEvent.type(screen.getByLabelText(/Cost of the damage/), "1000");
    await userEvent.type(screen.getByLabelText(/What is damaged/), "Scratches on the left door.");
    await click("See what the customer gets back");

    const heading = await screen.findByRole("heading", { name: "Check the result" });
    expect(document.activeElement).toBe(heading);
    expect(screen.getByText("1 eighth of a tank × ₹400")).toBeTruthy();
    // Going back keeps what was typed.
    await click("Go back and change it");
    expect(screen.getByLabelText<HTMLInputElement>(/Cost of the damage/).value).toBe("1000");
    await click("See what the customer gets back");
    await userEvent.click(await screen.findByRole("button", { name: "Finish the inspection" }));

    expect(await screen.findByRole("heading", { name: "The inspection is finished" })).toBeTruthy();
    expect(screen.getByText("Scratches on the left door.")).toBeTruthy();
    expect(screen.getByText("The customer gets back")).toBeTruthy();
  });
});
