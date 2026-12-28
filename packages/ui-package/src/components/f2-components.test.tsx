import { CalendarDate, CalendarDateTime } from "@internationalized/date";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  AvailabilityCalendar,
  BarChart,
  BottomNav,
  ConsoleLayout,
  DateTimePicker,
  ImageGallery,
  MapView,
  OtpInput,
  PriceBreakdown,
  RatingInput,
  SideNav,
  SplitBar,
  StatCard,
  Timeline,
  UIProvider,
} from "../index";

describe("DateTimePicker", () => {
  const min = new CalendarDateTime(2027, 1, 10, 9, 15);
  function Example({ onChange }: { onChange: (v: CalendarDateTime | null) => void }) {
    const [value, setValue] = useState<CalendarDateTime | null>(new CalendarDateTime(2027, 1, 11, 8, 0));
    return <DateTimePicker label="Pick-up" value={value} minValue={min} onChange={(v) => { setValue(v); onChange(v); }} />;
  }

  it("changes the time and keeps the date", async () => {
    const onChange = vi.fn();
    render(<Example onChange={onChange} />);
    await userEvent.selectOptions(screen.getByLabelText("Time"), "2:30 pm");
    expect(onChange.mock.lastCall?.[0].toString()).toBe("2027-01-11T14:30:00");
  });

  it("clears a time that is too early for the new date", async () => {
    const onChange = vi.fn();
    render(<Example onChange={onChange} />);
    await userEvent.click(screen.getByRole("spinbutton", { name: /day/i }));
    await userEvent.keyboard("{ArrowDown}");
    expect(onChange).toHaveBeenLastCalledWith(null);
    const time = screen.getByLabelText("Time");
    expect(time).toHaveProperty("value", "");
    expect(within(time).getByRole("option", { name: "9:00 am" })).toHaveProperty("disabled", true);
    await userEvent.selectOptions(time, "9:30 am");
    expect(onChange.mock.lastCall?.[0].toString()).toBe("2027-01-10T09:30:00");
  });
});

describe("OtpInput", () => {
  function Example({ onComplete }: { onComplete: (v: string) => void }) {
    const [value, setValue] = useState("");
    return <OtpInput label="Start code" length={4} value={value} onChange={setValue} onComplete={onComplete} />;
  }
  it("takes digits only and reports the full code once", async () => {
    const onComplete = vi.fn();
    render(<Example onComplete={onComplete} />);
    const input = screen.getByLabelText("Start code");
    await userEvent.type(input, "4a8 219");
    expect(input).toHaveProperty("value", "4821");
    expect(onComplete).toHaveBeenCalledExactlyOnceWith("4821");
  });
  it("accepts a pasted code", async () => {
    const onComplete = vi.fn();
    render(<Example onComplete={onComplete} />);
    await userEvent.click(screen.getByLabelText("Start code"));
    await userEvent.paste("48 21");
    expect(onComplete).toHaveBeenCalledWith("4821");
  });
});

describe("AvailabilityCalendar", () => {
  it("shows which day has the keyboard focus", async () => {
    render(<AvailabilityCalendar label="Availability" value={null} onChange={vi.fn()} blockedRanges={[]} />);
    while (document.activeElement?.closest("[role=gridcell]") === null) await userEvent.tab();
    expect(document.activeElement?.className).toContain("focus-halo");
    expect(document.activeElement?.getAttribute("data-focus-visible")).toBe("true");
  });

  it("doesn't let the user choose taken days", async () => {
    const onChange = vi.fn();
    render(
      <AvailabilityCalendar
        label="Availability"
        value={null}
        onChange={onChange}
        minValue={new CalendarDate(2027, 1, 1)}
        blockedRanges={[{ start: new CalendarDate(2027, 1, 12), end: new CalendarDate(2027, 1, 14) }]}
      />,
    );
    // The calendar opens on today's month, so move to January 2027.
    const day = (n: number) => screen.queryByRole("button", { name: new RegExp(`January ${n}, 2027`) });
    while (!day(13)) await userEvent.click(screen.getAllByRole("button", { name: "Next" })[0]!);
    expect(day(13)?.getAttribute("aria-disabled")).toBe("true");
    await userEvent.click(day(5)!);
    await userEvent.click(day(7)!);
    expect(onChange.mock.lastCall?.[0].end.toString()).toBe("2027-01-07");
  });
});

describe("BottomNav", () => {
  const items = [{ href: "/driver", label: "Home" }, { href: "/driver/trips", label: "Trips" }];

  it("marks only the closest page", () => {
    render(<BottomNav items={items} currentHref="/driver/trips/booking-1" />);
    expect(screen.getByRole("link", { name: "Trips" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Home" }).getAttribute("aria-current")).toBeNull();
  });

  it("replaces the menu button of the console on small screens", () => {
    const { rerender } = render(<ConsoleLayout sections={[{ items }]} currentHref="/driver">page</ConsoleLayout>);
    expect(screen.getByRole("button", { name: "Menu" })).toBeTruthy();
    rerender(<ConsoleLayout sections={[{ items }]} currentHref="/driver" smallScreenNav="bottom" footer={<p>the footer</p>}>page</ConsoleLayout>);
    expect(screen.queryByRole("button", { name: "Menu" })).toBeNull();
    // The side menu of large screens, and the bar.
    expect(screen.getAllByRole("link", { name: "Trips" })).toHaveLength(2);
    // The bar takes the place of the footer on small screens.
    expect(screen.getByText("the footer").parentElement?.className).toContain("hidden lg:block");
  });
});

describe("SideNav", () => {
  const sections = [{ items: [{ href: "/", label: "Overview" }, { href: "/partners", label: "Partners" }, { href: "/partners/verify", label: "Checks" }] }];
  it("marks only the closest page, adds the basePath and navigates inside the app", async () => {
    const navigate = vi.fn();
    const onNavigate = vi.fn();
    render(
      <UIProvider navigate={navigate} useHref={(href) => `/admin${href}`}>
        <SideNav sections={sections} currentHref="/partners/verify/12" onNavigate={onNavigate} />
      </UIProvider>,
    );
    const current = screen.getAllByRole("link").filter((l) => l.getAttribute("aria-current") === "page");
    expect(current.map((l) => l.textContent)).toEqual(["Checks"]);
    const partners = screen.getByRole("link", { name: "Partners" });
    expect(partners.getAttribute("href")).toBe("/admin/partners");
    await userEvent.click(partners);
    expect(navigate).toHaveBeenCalledWith("/partners", undefined);
    expect(onNavigate).toHaveBeenCalledOnce();
  });
});

describe("ImageGallery", () => {
  it("moves through photos and wraps around", async () => {
    render(<ImageGallery label="Photos" images={[{ src: "/a.jpg", alt: "Front" }, { src: "/b.jpg", alt: "Back" }]} />);
    await userEvent.click(screen.getByRole("button", { name: "Previous photo" }));
    expect(screen.getByAltText("Back")).toBeTruthy();
    await userEvent.click(screen.getByRole("button", { name: "Show photo 1" }));
    expect(screen.getByAltText("Front")).toBeTruthy();
  });
  it("says when there are no photos", () => {
    render(<ImageGallery label="Photos" images={[]} />);
    expect(screen.getByText("No photos yet")).toBeTruthy();
  });
  it("shows the fallback instead, when there is one", () => {
    render(<ImageGallery label="Photos" images={[]} fallback={<p>Drawing</p>} />);
    expect(screen.getByText("Drawing")).toBeTruthy();
    expect(screen.queryByText("No photos yet")).toBeNull();
  });
});

describe("display components", () => {
  it("PriceBreakdown shows the given total and never adds up itself", () => {
    render(<PriceBreakdown lines={[{ id: "a", label: "Rental", detail: "2 days", amount: 1800 }]} total={6800} />);
    expect(screen.getByText("₹1,800")).toBeTruthy();
    expect(screen.getByText("₹6,800")).toBeTruthy();
  });
  it("Timeline says the status in words", () => {
    render(<Timeline items={[{ id: "1", title: "Paid" }, { id: "2", title: "Trip", status: "current" }]} />);
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["Paid (Done)", "Trip (Now)"]);
  });
  it("StatCard reads the direction aloud", () => {
    render(<StatCard label="Trips" value="18" trend={{ direction: "up", label: "4 more than last week" }} />);
    expect(screen.getByLabelText("Up")).toBeTruthy();
  });
  it("MapView lists its places and copes with a single one", () => {
    render(<MapView label="Centre" markers={[{ id: "a", label: "Airport", lat: 13, lng: 77 }]} />);
    expect(within(screen.getByRole("figure", { name: "Centre" })).getByText("Airport")).toBeTruthy();
  });
});

describe("RatingInput", () => {
  function Example() {
    const [stars, setStars] = useState<number | null>(null);
    return <RatingInput label="How was your driver?" value={stars} onChange={setStars} error={stars === null && "Choose 1 to 5 stars"} required />;
  }

  it("lets people choose stars with the mouse or the keyboard", async () => {
    render(<Example />);
    const group = screen.getByRole("radiogroup", { name: /How was your driver/ });
    expect(group.getAttribute("aria-invalid")).toBe("true");
    expect(within(group).getAllByRole("radio")).toHaveLength(5);
    await userEvent.click(screen.getByRole("radio", { name: "3 stars" }));
    expect(screen.getByText("3 of 5")).toBeTruthy();
    expect(screen.queryByText("Choose 1 to 5 stars")).toBeNull();
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "4 stars" }).checked).toBe(true);
  });
});

describe("BarChart", () => {
  const rupees = (value: number) => `₹${value}`;
  const chart = (data: { id: string; label: string; detail: string; parts: { paid: number; pending: number } }[]) => (
    <BarChart
      label="Earned"
      data={data}
      series={[{ id: "paid", label: "Paid", tone: "primary" }, { id: "pending", label: "Pending", tone: "callout" }]}
      formatValue={rupees}
      formatShort={(value) => `~${value}`}
    />
  );
  const WEEKS = [
    { id: "a", label: "7 Dec", detail: "7 – 13 Dec", parts: { paid: 300, pending: 0 } },
    { id: "b", label: "14 Dec", detail: "14 – 20 Dec", parts: { paid: 0, pending: 0 } },
    { id: "c", label: "21 Dec", detail: "21 – 27 Dec", parts: { paid: 50, pending: 100 } },
  ];

  it("gives screen readers every number in a table", () => {
    render(chart(WEEKS));
    const table = screen.getByRole("table", { name: "Earned" });
    expect(within(table).getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual(["Paid", "Pending"]);
    expect(within(table).getByRole("row", { name: "21 – 27 Dec ₹50 ₹100" })).toBeTruthy();
  });

  it("shows the exact values of the latest bar, or of the one under the pointer", async () => {
    const { container } = render(chart(WEEKS));
    const line = () => container.querySelector("p")?.textContent;
    expect(line()).toBe("21 – 27 Dec");
    const first = container.querySelector('[data-bar="a"]');
    if (!first) throw new Error("No bar");
    await userEvent.hover(first);
    expect(line()).toBe("7 – 13 Dec");
    // An empty week has no number on it.
    expect(container.querySelector('[data-bar="b"]')?.textContent).toBe("14 Dec");
  });

  it("survives an empty chart", () => {
    render(chart(WEEKS.map((week) => ({ ...week, parts: { paid: 0, pending: 0 } }))));
    expect(document.body.innerHTML).not.toContain("NaN");
  });
});

describe("SplitBar", () => {
  const parts = (keep: number, fee: number) => [
    { id: "keep", label: "You keep", value: keep, tone: "primary" as const },
    { id: "fee", label: "Fee", value: fee, tone: "highlight" as const },
  ];

  it("writes the amount and share of every part", () => {
    render(<SplitBar label="Split" parts={parts(750, 250)} formatValue={(v) => `₹${v}`} />);
    expect(within(screen.getByRole("list", { name: "Split" })).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["You keep₹75075%", "Fee₹25025%"]);
  });

  it("shows zero without dividing by it", () => {
    render(<SplitBar label="Split" parts={parts(0, 0)} formatValue={(v) => `₹${v}`} />);
    expect(screen.getByText("You keep").closest("li")?.textContent).toBe("You keep₹00%");
  });
});
