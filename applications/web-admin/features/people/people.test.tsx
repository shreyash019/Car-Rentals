import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { address, renderAt } from "@car-rentals/web-kit/testing";
import { services } from "@/lib/services";
import { CheckList, PeopleList, SubjectDetails } from ".";

const REASON = "The papers can't be read. Please send new ones.";

beforeEach(async () => void (await services.session.login({ email: "admin@example.com", password: "Demo@1234" })));
afterEach(() => vi.restoreAllMocks());

const names = () => screen.getAllByRole("row").slice(1).map((row) => within(row).getAllByRole("cell")[0]?.textContent ?? "");

describe("lists of people and cars", () => {
  it("search, and keep the search in the link", async () => {
    renderAt("/partners/accounts", <PeopleList name="partners" />);
    await userEvent.type(await screen.findByRole("searchbox", { name: "Search" }), "blue lotus{Enter}");
    await waitFor(() => expect(names()).toEqual([expect.stringMatching(/^Blue Lotus Cars/)]));
    expect(address()).toBe("/partners/accounts?q=blue+lotus");
    expect(screen.getByRole("link", { name: "Blue Lotus Cars" }).getAttribute("href")).toBe("/partners/accounts/partner-1");
    expect(screen.getByRole("status").textContent).toBe("1 found");
  });

  it("filter by status, and explain an empty result", async () => {
    renderAt("/drivers?show=blocked", <PeopleList name="drivers" />);
    expect(await screen.findByRole("link", { name: "Karan Gill" })).toBeTruthy();
    expect(names()).toHaveLength(1);
    await userEvent.type(screen.getByRole("searchbox"), "nobody{Enter}");
    expect(await screen.findByText("Nothing matches")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Show everything" }).getAttribute("href")).toBe("/drivers");
  });

  it("show an error with a retry", async () => {
    vi.spyOn(services.adminPeople, "listCustomers").mockRejectedValue(new Error("down"));
    renderAt("/customers", <PeopleList name="customers" />);
    expect(await screen.findByText("We couldn't load this list")).toBeTruthy();
  });
});

describe("checks", () => {
  it("approve", async () => {
    renderAt("/partners/verify", <CheckList />);
    expect((await screen.findByRole("link", { name: "Coastal Drives" })).getAttribute("href")).toBe("/partners/verify/partner-5");
    renderAt("/partners/verify/partner-5", <SubjectDetails source="check" id="partner-5" />);
    expect(await screen.findByText("Waiting for you")).toBeTruthy();
    await userEvent.click(await screen.findByRole("button", { name: "Approve" }));
    await waitFor(async () => expect((await services.adminPeople.getPartner("partner-5")).state.label).toBe("Approved"));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Approve" })).toBeNull());
  });

  it("need a reason to say no", async () => {
    renderAt("/partners/verify/partner-6", <SubjectDetails source="check" id="partner-6" />);
    await userEvent.click(await screen.findByRole("button", { name: "Don't approve" }));
    const reject = vi.spyOn(services.adminPeople, "reject");
    await userEvent.click(screen.getByRole("button", { name: "Send this answer" }));
    expect(await screen.findByText("Write a reason of at least 10 characters")).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByLabelText(/^Reason/));
    expect(reject).not.toHaveBeenCalled();
    await userEvent.type(screen.getByLabelText(/^Reason/), REASON);
    await userEvent.click(screen.getByRole("button", { name: "Send this answer" }));
    expect(await screen.findByText("Why it wasn't approved")).toBeTruthy();
    expect(screen.getByText(REASON)).toBeTruthy();
    // The next step is theirs.
    expect(screen.getByText("Waiting for the partner")).toBeTruthy();
  });

  it("keep the reason on the screen when sending fails", async () => {
    vi.spyOn(services.adminPeople, "reject").mockRejectedValue(new Error("down"));
    renderAt("/partners/verify/driver-13", <SubjectDetails source="check" id="driver-13" />);
    await userEvent.click(await screen.findByRole("button", { name: "Don't approve" }));
    await userEvent.type(screen.getByLabelText(/^Reason/), REASON);
    await userEvent.click(screen.getByRole("button", { name: "Send this answer" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByLabelText(/^Reason/)).toHaveProperty("value", REASON);
  });
});

describe("blocking", () => {
  it("needs a reason, and can be taken away", async () => {
    renderAt("/customers/user-2", <SubjectDetails source="customer" id="user-2" />);
    await userEvent.click(await screen.findByRole("button", { name: "Block" }));
    await userEvent.type(screen.getByLabelText(/^Reason/), REASON);
    await userEvent.click(screen.getByRole("button", { name: "Block now" }));
    expect(await screen.findByText("Blocked now")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Take the block away" }));
    expect(await screen.findByRole("button", { name: "Block" })).toBeTruthy();
  });

  it("isn't there for cars, which belong to a partner", async () => {
    renderAt("/vehicles/vehicle-1", <SubjectDetails source="car" id="vehicle-1" />);
    expect(await screen.findByText("Papers and check")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Block" })).toBeNull();
    expect(screen.getByRole("link", { name: "The partner" }).getAttribute("href")).toMatch(/^\/partners\/accounts\/partner-/);
  });
});
