import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MapView } from "../index";
import type { MapEngineOptions } from "../lib/map-engine";

// jsdom can't draw a real map, so the tests play the part of MapLibre.
const { createMapEngine, engine } = vi.hoisted(() => {
  const engine = { show: vi.fn(), destroy: vi.fn() };
  return { engine, createMapEngine: vi.fn((options: unknown) => (void options, engine)) };
});
vi.mock("../lib/map-engine", () => ({ createMapEngine }));

const MARKERS = [
  { id: "a", label: "Airport Centre", lat: 28.55, lng: 77.12 },
  { id: "b", label: "Faridabad Centre", lat: 28.42, lng: 77.32 },
];
const FAILED = /The map couldn't load/;
const showMap = (styleUrl?: string) => render(<MapView label="Our centres" markers={MARKERS} styleUrl={styleUrl} />);
const lastOptions = () => createMapEngine.mock.lastCall?.[0] as MapEngineOptions;

async function showRealMap() {
  const view = showMap("https://maps.example/style");
  await waitFor(() => expect(engine.show).toHaveBeenCalled());
  return view;
}

describe("MapView with a real map", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createMapEngine.mockImplementation(() => engine);
  });

  it("never loads the real map without a style", async () => {
    showMap();
    await act(async () => {});
    expect(createMapEngine).not.toHaveBeenCalled();
    expect(screen.getByText("Airport Centre")).toBeTruthy();
  });

  it("puts numbered pins on the map, and lists the names as text", async () => {
    await showRealMap();
    expect(engine.show.mock.lastCall?.[0]).toMatchObject({
      pins: [
        { id: "a", lat: 28.55, lng: 77.12, text: "1" },
        { id: "b", lat: 28.42, lng: 77.32, text: "2" },
      ],
      route: [],
      isRouteApproximate: false,
    });
    act(() => lastOptions().onReady());
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual(["1Airport Centre", "2Faridabad Centre"]);
    expect(screen.queryByText(FAILED)).toBeNull();
  });

  it("draws a route once, and says when it is only a straight line", async () => {
    const trip = (isApproximate: boolean) => (
      <MapView label="Trip" markers={MARKERS} route={MARKERS} isRouteApproximate={isApproximate} styleUrl="https://maps.example/style" />
    );
    const { rerender } = render(trip(false));
    await waitFor(() => expect(engine.show).toHaveBeenCalledTimes(1));
    expect(engine.show.mock.lastCall?.[0]).toMatchObject({ route: MARKERS, isRouteApproximate: false });
    expect(screen.queryByText(/Approximate route/)).toBeNull();

    // The same data again must not move the map back.
    rerender(trip(false));
    expect(engine.show).toHaveBeenCalledTimes(1);

    rerender(trip(true));
    expect(engine.show.mock.lastCall?.[0]).toMatchObject({ isRouteApproximate: true });
    expect(screen.getByText(/Approximate route/)).toBeTruthy();
  });

  it("shows the drawing and a message when the style can't be loaded", async () => {
    await showRealMap();
    act(() => lastOptions().onFail());
    expect(screen.getByText(FAILED)).toBeTruthy();
    expect(screen.getByText("Airport Centre")).toBeTruthy();
    expect(engine.destroy).toHaveBeenCalledTimes(1);
  });

  it("does the same when the browser can't draw maps", async () => {
    createMapEngine.mockImplementation(() => {
      throw new Error("No WebGL2");
    });
    showMap("https://maps.example/style");
    expect(await screen.findByText(FAILED)).toBeTruthy();
  });

  describe("when loading takes long", () => {
    beforeEach(() => void vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] }));
    afterEach(() => void vi.useRealTimers());

    async function showSlowMap() {
      showMap("https://maps.example/style");
      // Only the map code has loaded. The map itself isn't ready yet.
      await act(async () => void (await import("../lib/map-engine")));
      expect(createMapEngine).toHaveBeenCalledTimes(1);
    }

    it("gives up and shows the drawing", async () => {
      await showSlowMap();
      act(() => vi.advanceTimersByTime(15_000));
      expect(screen.getByText(FAILED)).toBeTruthy();
      expect(engine.destroy).toHaveBeenCalledTimes(1);
    });

    it("keeps a map that is ready", async () => {
      await showSlowMap();
      act(() => lastOptions().onReady());
      act(() => vi.advanceTimersByTime(60_000));
      expect(screen.queryByText(FAILED)).toBeNull();
    });
  });

  it("removes the map when the page closes", async () => {
    const { unmount } = await showRealMap();
    unmount();
    expect(engine.destroy).toHaveBeenCalledTimes(1);
  });
});
