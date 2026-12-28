import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MapView } from "../index";
import type { MapEngineOptions } from "../lib/map-engine";

// jsdom can't draw a real map, so the tests play the part of MapLibre.
const { createMapEngine, engine } = vi.hoisted(() => {
  const engine = { carElement: document.createElement("div"), setLabel: vi.fn(), show: vi.fn(), moveCar: vi.fn(), centreOnCar: vi.fn(), destroy: vi.fn() };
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

  it("moves the car without touching the rest, and offers to centre it after the map was moved", async () => {
    const trip = (lat: number) => <MapView label="Trip" markers={MARKERS} route={MARKERS} car={{ label: "Your car", lat, lng: 77.2, heading: 90 }} styleUrl="https://maps.example/style" />;
    const { rerender } = render(trip(28.5));
    await waitFor(() => expect(engine.moveCar).toHaveBeenLastCalledWith({ lat: 28.5, lng: 77.2, heading: 90 }));
    act(() => lastOptions().onReady());
    rerender(trip(28.49));
    expect(engine.moveCar).toHaveBeenLastCalledWith({ lat: 28.49, lng: 77.2, heading: 90 });
    expect(engine.show).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Your car")).toBeTruthy();

    expect(screen.queryByRole("button", { name: "Centre on car" })).toBeNull();
    act(() => lastOptions().onUserMove());
    fireEvent.click(screen.getByRole("button", { name: "Centre on car" }));
    expect(engine.centreOnCar).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Centre on car" })).toBeNull();
  });

  it("shows a city without places, and keeps the same map when places and a new label come", async () => {
    const city = { lat: 28.61, lng: 77.2 };
    const none: typeof MARKERS = [];
    const map = (label: string, markers: typeof MARKERS) => <MapView isFullSize label={label} markers={markers} centre={city} styleUrl="https://maps.example/style" />;
    const { rerender } = render(map("Map of the city", none));
    await waitFor(() => expect(engine.show.mock.lastCall?.[0]).toMatchObject({ pins: [], centre: city }));
    expect(engine.setLabel).toHaveBeenLastCalledWith("Map of the city");

    rerender(map("Your trip", MARKERS));
    expect(engine.setLabel).toHaveBeenLastCalledWith("Your trip");
    expect(engine.show.mock.lastCall?.[0].pins).toHaveLength(2);
    expect(createMapEngine).toHaveBeenCalledTimes(1);
  });

  it("uses the dark style in the dark theme only", async () => {
    render(<MapView label="Trip" markers={MARKERS} styleUrl="https://maps.example/light" darkStyleUrl="https://maps.example/dark" />);
    await waitFor(() => expect(lastOptions().styleUrl).toBe("https://maps.example/light"));
    document.documentElement.dataset.theme = "dark";
    await waitFor(() => expect(lastOptions().styleUrl).toBe("https://maps.example/dark"));
    delete document.documentElement.dataset.theme;
    await waitFor(() => expect(lastOptions().styleUrl).toBe("https://maps.example/light"));
  });

  it("removes the map when the page closes", async () => {
    const { unmount } = await showRealMap();
    unmount();
    expect(engine.destroy).toHaveBeenCalledTimes(1);
  });
});
