import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FleetStreet, LoadOnView, RoadStory } from "../index";
import { toCarPlace } from "../lib/road-story";

afterEach(() => vi.unstubAllGlobals());

describe("the way of the car", () => {
  const places = [-100, 0, 300, 600];

  it("stops at every place, long enough to read, before it drives on", () => {
    expect(toCarPlace(0, places)).toEqual({ x: -100, reached: 0 });
    expect(toCarPlace(0.1, places).reached).toBe(0);
    for (const progress of [0.23, 0.33]) expect(toCarPlace(progress, places)).toEqual({ x: 0, reached: 1 });
    expect(toCarPlace(0.6, places)).toEqual({ x: 300, reached: 2 });
    expect(toCarPlace(1, places)).toEqual({ x: 600, reached: 3 });
    expect(toCarPlace(7, places)).toEqual({ x: 600, reached: 3 });
  });

  it("never drives backwards while people scroll down", () => {
    const way = Array.from({ length: 101 }, (_, i) => toCarPlace(i / 100, places).x);
    expect(way).toEqual([...way].sort((a, b) => a - b));
  });
});

describe("RoadStory", () => {
  it("shows all steps when nothing can move", () => {
    render(<RoadStory id="how" title="How it works" steps={[{ title: "Tell us", body: "Where to." }, { title: "Go", body: "Have fun." }]} />);
    expect(screen.getByRole("region", { name: "How it works" })).toBeTruthy();
    const steps = screen.getAllByRole("listitem");
    expect(steps).toHaveLength(2);
    for (const step of steps) expect(step.className).not.toContain("opacity-0");
  });

  it("keeps the rest of the page outside its own region", () => {
    render(<RoadStory id="how" title="How it works" steps={[{ title: "Go", body: "Have fun." }]}><p>Offers</p></RoadStory>);
    expect(screen.getByRole("region", { name: "How it works" }).contains(screen.getByText("Offers"))).toBe(false);
  });
});

describe("on the screen or not", () => {
  function stubObserver() {
    let tell: (isIntersecting: boolean) => void = () => {};
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
          tell = (isIntersecting) => callback([{ isIntersecting }]);
        }
        observe() {}
        disconnect() {
          tell = () => {};
        }
      },
    );
    return (isIntersecting: boolean) => act(() => tell(isIntersecting));
  }

  it("LoadOnView renders its content only when someone comes close, and keeps it", () => {
    const scroll = stubObserver();
    const Content = vi.fn(() => <p>the cars</p>);
    render(<LoadOnView placeholder={<p>soon</p>}><Content /></LoadOnView>);
    scroll(false);
    expect(Content).not.toHaveBeenCalled();
    expect(screen.getByText("soon")).toBeTruthy();
    scroll(true);
    expect(screen.getByText("the cars")).toBeTruthy();
    scroll(false);
    expect(screen.getByText("the cars")).toBeTruthy();
  });

  it("LoadOnView also loads for people who use the Tab key, so they don't miss its links", async () => {
    stubObserver();
    render(<LoadOnView placeholder={<p>soon</p>}><a href="/offers">an offer</a></LoadOnView>);
    expect(screen.queryByRole("link")).toBeNull();
    await userEvent.tab();
    expect(screen.getByRole("link", { name: "an offer" })).toBeTruthy();
  });

  it("FleetStreet moves only while it is on the screen, and stops when someone wants it to", async () => {
    const frames = vi.fn(() => 1);
    vi.stubGlobal("requestAnimationFrame", frames);
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    const scroll = stubObserver();
    render(<FleetStreet />);
    scroll(false);
    expect(frames).not.toHaveBeenCalled();
    scroll(true);
    expect(frames).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole("button", { name: "Stop the cars" }));
    expect(frames).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole("button", { name: "Let the cars drive" }));
    expect(frames).toHaveBeenCalledTimes(2);
  });

  it("FleetStreet stands still for people who want less motion", () => {
    const frames = vi.fn(() => 1);
    vi.stubGlobal("requestAnimationFrame", frames);
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const scroll = stubObserver();
    render(<FleetStreet />);
    scroll(true);
    expect(frames).not.toHaveBeenCalled();
  });
});
