import { beforeEach, describe, expect, it, vi } from "vitest";
import { createMapEngine } from "./map-engine";

const fake = vi.hoisted(() => ({
  /** Same order as the real style: arrows, bridges, names. */
  layers: [
    { id: "road", type: "line" },
    { id: "one-way-arrows", type: "symbol", layout: { "icon-image": "arrow" } },
    { id: "bridge", type: "line" },
    { id: "street-names", type: "symbol", layout: { "text-field": "{name}" } },
  ] as { id: string; type: string; layout?: Record<string, string> }[],
  sources: new Set<string>(),
  loadStyle: () => {},
}));

vi.mock("maplibre-gl/dist/maplibre-gl.css", () => ({}));
vi.mock("maplibre-gl", () => ({
  setWorkerUrl: () => {},
  NavigationControl: class {},
  LngLatBounds: class {
    extend() {
      return this;
    }
  },
  Marker: class {},
  Map: class {
    touchZoomRotate = { disableRotation: () => {} };
    keyboard = { disableRotation: () => {} };
    addControl() {}
    on() {}
    fitBounds() {}
    remove() {}
    once(event: string, run: () => void) {
      if (event === "style.load") fake.loadStyle = run;
    }
    getStyle = () => ({ layers: fake.layers });
    getLayer = (id: string) => fake.layers.find((layer) => layer.id === id);
    getSource = (id: string) => fake.sources.has(id);
    addSource = (id: string) => fake.sources.add(id);
    removeSource = (id: string) => fake.sources.delete(id);
    removeLayer = (id: string) => {
      fake.layers = fake.layers.filter((layer) => layer.id !== id);
    };
    addLayer = (layer: { id: string; type: string }, below?: string) => {
      const at = fake.layers.findIndex(({ id }) => id === below);
      fake.layers.splice(at < 0 ? fake.layers.length : at, 0, layer);
    };
  },
}));

const ROUTE = [{ lat: 28.64, lng: 77.22 }, { lat: 28.57, lng: 77.32 }];
const ids = () => fake.layers.map((layer) => layer.id);

describe("route on the street map", () => {
  beforeEach(() => {
    fake.sources.clear();
    fake.layers = fake.layers.filter((layer) => !layer.id.startsWith("route"));
  });

  const start = () =>
    createMapEngine({ container: document.createElement("div"), styleUrl: "https://maps.example/style", label: "Trip", onReady: () => {}, onFail: () => {} });

  it("is above the bridges and under the names", () => {
    const engine = start();
    engine.show({ pins: [], route: ROUTE, isRouteApproximate: false });
    expect(ids()).not.toContain("route-line");

    fake.loadStyle();
    expect(ids()).toEqual(["road", "one-way-arrows", "bridge", "route-edge", "route-line", "street-names"]);
  });

  it("replaces the old route instead of adding a second one", () => {
    const engine = start();
    fake.loadStyle();
    engine.show({ pins: [], route: ROUTE, isRouteApproximate: false });
    engine.show({ pins: [], route: ROUTE, isRouteApproximate: true });
    expect(ids().filter((id) => id.startsWith("route"))).toEqual(["route-line"]);

    engine.show({ pins: [], route: [], isRouteApproximate: false });
    expect(ids().filter((id) => id.startsWith("route"))).toEqual([]);
  });
});
