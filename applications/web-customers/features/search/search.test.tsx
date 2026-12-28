import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { address, renderAt } from "@car-rentals/web-kit/testing";
import { CabOffers } from "@/features/cab-booking";
import { HourlyOffers } from "@/features/hourly-booking";
import { CarList } from "@/features/self-drive";
import { services } from "@/lib/services";
import { CabSearchForm, HomeSearch, HourlySearchBar, HourlySearchForm, SelfDriveSearchBar, SelfDriveSearchForm } from ".";

// Far enough away that no sample booking is in the way.
const DAY = "2099-03-10";
const button = (name: string) => screen.getByRole("button", { name });

async function choosePlace(label: RegExp, text: string) {
  const field = await screen.findByRole("combobox", { name: label });
  await userEvent.type(field, text);
  // The best match is first, e.g. "Khan Market" before "Khan Market Metro".
  const [best] = await screen.findAllByRole("option", { name: new RegExp(text) });
  if (!best) throw new Error(`No place ${text}`);
  await userEvent.click(best);
}

describe("search forms", () => {
  it("cab: puts the two places in the link", async () => {
    renderAt("/", <CabSearchForm />);
    await choosePlace(/^Pickup/, "New Delhi Railway");
    await choosePlace(/^Drop/, "Khan Market");
    await userEvent.click(button("See cab prices"));
    await waitFor(() => expect(address()).toBe("/cab?pickup=station&drop=market"));
  });

  it("cab: explains what is missing and moves focus there", async () => {
    renderAt("/", <CabSearchForm />);
    const pickup = await screen.findByRole("combobox", { name: /^Pickup/ });
    await userEvent.click(button("See cab prices"));
    expect(await screen.findByText("Choose a pickup place")).toBeTruthy();
    expect(screen.getByText("Choose a drop place")).toBeTruthy();
    expect(document.activeElement).toBe(pickup);
    expect(address()).toBe("/");
  });

  it("hourly: fills the form from the link and keeps it when one thing changes", async () => {
    renderAt(`/hourly?pickup=airport&start=${DAY}T10%3A00&minutes=120&km=30`, <HourlySearchForm />);
    await userEvent.selectOptions(await screen.findByLabelText(/^Length/), "4 hours");
    await userEvent.click(button("See hourly prices"));
    await waitFor(() => expect(address()).toBe(`/hourly?pickup=airport&start=${DAY}T10%3A00&minutes=240&km=30`));
  });

  it("self-drive: refuses a start in the past", async () => {
    renderAt("/self-drive?start=2020-01-01T10%3A00&end=2020-01-02T10%3A00", <SelfDriveSearchForm />);
    await userEvent.click(await screen.findByRole("button", { name: "Find free cars" }));
    expect(await screen.findByText("This is too soon. Choose a later time")).toBeTruthy();
    expect(address()).toContain("2020-01-01");
  });

  it("self-drive: shows the search in words after it, and opens the form again", async () => {
    renderAt(`/self-drive?centre=centre-1&start=${DAY}T10%3A00&end=${DAY}T18%3A00`, <SelfDriveSearchBar />);
    expect(screen.getByText("10 Mar 2099, 10:00 am – 6:00 pm")).toBeTruthy();
    const edit = button("Edit search");
    expect(edit.getAttribute("aria-expanded")).toBe("false");
    await userEvent.click(edit);
    expect(button("Close search").getAttribute("aria-expanded")).toBe("true");
    await userEvent.click(await screen.findByRole("button", { name: "Find free cars" }));
    await waitFor(() => expect(button("Edit search")).toBeTruthy());
  });

  it("hourly: shows the search in words, and closes the form after a new one", async () => {
    renderAt(`/hourly?pickup=airport&start=${DAY}T10%3A00&minutes=240&km=40`, <HourlySearchBar />);
    expect(screen.getByText("10 Mar 2099, 10:00 am – 2:00 pm · 40 km")).toBeTruthy();
    await userEvent.click(button("Edit search"));
    await userEvent.selectOptions(await screen.findByLabelText(/^Length/), "2 hours");
    await userEvent.click(button("See hourly prices"));
    expect(await screen.findByText("10 Mar 2099, 10:00 am – 12:00 pm · 40 km")).toBeTruthy();
    expect(button("Edit search").getAttribute("aria-expanded")).toBe("false");
  });

  it.each(["minutes=5", "minutes=240&km=none"])("hourly: has nothing to show in words for a wrong link: %s", (rest) => {
    renderAt(`/hourly?pickup=airport&start=${DAY}T10%3A00&${rest}`, <HourlySearchBar />);
    expect(screen.queryByRole("button", { name: "Edit search" })).toBeNull();
  });

  it("self-drive: has nothing to show in words without times", () => {
    renderAt("/self-drive?centre=centre-1", <SelfDriveSearchBar />);
    expect(screen.queryByRole("button", { name: "Edit search" })).toBeNull();
  });

  it("home: keeps what was typed after changing tabs", async () => {
    renderAt("/", <HomeSearch />);
    await choosePlace(/^Pickup/, "New Delhi Railway");
    await userEvent.click(screen.getByRole("tab", { name: "Hourly" }));
    expect(button("See hourly prices")).toBeTruthy();
    await userEvent.click(screen.getByRole("tab", { name: "Cab" }));
    expect(screen.getByRole<HTMLInputElement>("combobox", { name: /^Pickup/ }).value).toBe("New Delhi Railway Station");
  });
});

describe("results", () => {
  it("cab: asks for a search first, then shows prices", async () => {
    const prompt = renderAt("/cab", <CabOffers />);
    expect(screen.getByText("Where to?")).toBeTruthy();
    prompt.unmount();

    renderAt("/cab?pickup=station&drop=market", <CabOffers />);
    expect(screen.getByText("Loading…")).toBeTruthy();
    expect(await screen.findAllByRole("radio")).toHaveLength(4);
    expect(screen.getByRole("radio", { name: /^Sedan 4 seats · \d+ min away ₹/ })).toBeTruthy();
    // Only the chosen car type shows every part of its price.
    expect(screen.getAllByText("Base fare")).toHaveLength(1);
  });

  it.each(["/cab?pickup=station", "/cab?pickup=station&drop=moon"])("cab: explains a link that can't be used: %s", async (href) => {
    renderAt(href, <CabOffers />);
    expect(await screen.findByText("Check your search")).toBeTruthy();
  });

  it("hourly: shows an estimate for the chosen time", async () => {
    renderAt(`/hourly?pickup=airport&start=${DAY}T10%3A00&minutes=240&km=40`, <HourlyOffers />);
    expect(await screen.findByText(/10 Mar 2099, 10:00 am – 2:00 pm/)).toBeTruthy();
    expect(screen.getAllByText("₹1,480").length).toBeGreaterThan(0);
  });

  it("self-drive: shows every car first, then free cars for a time", async () => {
    const all = renderAt("/self-drive", <CarList />);
    expect(await screen.findByRole("heading", { name: "All cars" })).toBeTruthy();
    all.unmount();
    renderAt(`/self-drive?start=${DAY}T10%3A00&end=${DAY}T18%3A00`, <CarList />);
    // 18 cars, but one is overdue: it isn't back yet, so nobody else can have it.
    expect(await screen.findByText(/17 free: 10 Mar 2099/)).toBeTruthy();
  });

  it("shows an error with a retry that works", async () => {
    const load = vi.spyOn(services.search, "findCabOffers").mockRejectedValueOnce(new Error("offline"));
    renderAt("/cab?pickup=station&drop=market", <CabOffers />);
    expect(await screen.findByText("We couldn't load the results")).toBeTruthy();
    await userEvent.click(button("Try again"));
    expect(await screen.findByRole("radio", { name: /^Sedan/ })).toBeTruthy();
    load.mockRestore();
  });
});
