import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMapEngine } from "./map-engine";

type Layer = { id: string; type: string; layout?: Record<string, string> };
type Place = [lng: number, lat: number];
type Marker = { element: HTMLElement; at: Place; rotation: number; isRemoved: boolean };

const fake = vi.hoisted(() => ({
  layers: [] as Layer[],
  sources: new Map<string, { data: { geometry: { coordinates: Place[] } } }>(),
  markers: [] as Marker[],
  handlers: new Map<string, (event: object) => void>(),
  fitted: 0,
  centre: undefined as Place | undefined,
  isRemoved: false,
  protocols: new Map<string, unknown>(),
}));

vi.mock("maplibre-gl/dist/maplibre-gl.css", () => ({}));
vi.mock("maplibre-gl", () => {
  class GeoJSONSource {
    constructor(public data: { geometry: { coordinates: Place[] } }) {}
    setData(data: { geometry: { coordinates: Place[] } }) {
      this.data = data;
    }
  }
  return {
    setWorkerUrl: () => {},
    addProtocol: (name: string, load: unknown) => fake.protocols.set(name, load),
    GeoJSONSource,
    NavigationControl: class {},
    LngLatBounds: class {
      extend() {
        return this;
      }
    },
    Marker: class {
      marker: Marker;
      constructor({ element }: { element: HTMLElement }) {
        this.marker = { element, at: [0, 0], rotation: 0, isRemoved: false };
        fake.markers.push(this.marker);
      }
      setLngLat(at: Place) {
        this.marker.at = at;
        return this;
      }
      setRotation(rotation: number) {
        this.marker.rotation = rotation;
        return this;
      }
      addTo() {
        return this;
      }
      remove() {
        this.marker.isRemoved = true;
      }
    },
    Map: class {
      touchZoomRotate = { disableRotation: () => {} };
      keyboard = { disableRotation: () => {} };
      addControl() {}
      on(event: string, run: (event: object) => void) {
        fake.handlers.set(event, run);
      }
      once(event: string, run: (event: object) => void) {
        fake.handlers.set(event, run);
      }
      fitBounds() {
        fake.fitted += 1;
      }
      easeTo({ center }: { center: Place }) {
        fake.centre = center;
        fake.handlers.get("moveend")?.({});
      }
      jumpTo({ center }: { center: Place }) {
        fake.centre = center;
      }
      setCenter(center: Place) {
        fake.centre = center;
      }
      getZoom = () => 10;
      getCanvas = () => document.createElement("canvas");
      remove() {
        fake.isRemoved = true;
      }
      getStyle = () => ({ layers: fake.layers });
      getLayer = (id: string) => fake.layers.find((layer) => layer.id === id);
      getSource = (id: string) => fake.sources.get(id);
      addSource = (id: string, { data }: { data: { geometry: { coordinates: Place[] } } }) => fake.sources.set(id, new GeoJSONSource(data));
      removeSource = (id: string) => fake.sources.delete(id);
      removeLayer = (id: string) => {
        fake.layers = fake.layers.filter((layer) => layer.id !== id);
      };
      addLayer = (layer: Layer, below?: string) => {
        const at = fake.layers.findIndex(({ id }) => id === below);
        fake.layers.splice(at < 0 ? fake.layers.length : at, 0, layer);
      };
    },
  };
});

/** Goes north, then east. */
const ROUTE = [{ lat: 28.6, lng: 77.2 }, { lat: 28.61, lng: 77.2 }, { lat: 28.61, lng: 77.21 }];
const ON_ROAD = { pins: [], route: ROUTE, isRouteApproximate: false };
const ids = () => fake.layers.map((layer) => layer.id);
const onUserMove = vi.fn();
let isMotionReduced = false;

function start() {
  const engine = createMapEngine({
    container: document.createElement("div"),
    styleUrl: "https://maps.example/style",
    onReady: () => {},
    onFail: () => {},
    onUserMove,
  });
  return { engine, loadStyle: () => fake.handlers.get("style.load")?.({}), car: () => fake.markers.find((m) => m.element === engine.carElement) };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
  vi.stubGlobal("matchMedia", () => ({ matches: isMotionReduced }));
  onUserMove.mockClear();
  isMotionReduced = false;
  // Same order as the real style: arrows, bridges, names.
  fake.layers = [
    { id: "road", type: "line" },
    { id: "one-way-arrows", type: "symbol", layout: { "icon-image": "arrow" } },
    { id: "bridge", type: "line" },
    { id: "street-names", type: "symbol", layout: { "text-field": "{name}" } },
  ];
  fake.sources.clear();
  fake.handlers.clear();
  Object.assign(fake, { markers: [], fitted: 0, centre: undefined, isRemoved: false });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("our own map file", () => {
  it("draws the route above every road, also when the style has names below its roads", () => {
    fake.layers = [
      { id: "water-names", type: "symbol", layout: { "text-field": "{name}" } },
      { id: "road", type: "line" },
      { id: "place-names", type: "symbol", layout: { "text-field": "{name}" } },
    ];
    const { engine, loadStyle } = start();
    engine.show(ON_ROAD);
    loadStyle();
    expect(ids()).toEqual(["water-names", "road", "route-edge", "route-driven", "route-line", "place-names"]);
  });

  it("shows the city while there is nothing else to show", () => {
    const { engine } = start();
    const centre = { lat: 28.61, lng: 77.2 };
    engine.show({ pins: [], route: [], isRouteApproximate: false, centre });
    expect(fake.centre).toEqual([77.2, 28.61]);
    expect(fake.fitted).toBe(0);
    engine.show({ ...ON_ROAD, centre });
    expect(fake.fitted).toBe(1);
  });

  it("can be read by the map", () => {
    expect(fake.protocols.get("pmtiles")).toBeTypeOf("function");
  });
});

describe("route on the street map", () => {
  it("is above the bridges and under the names", () => {
    const { engine, loadStyle } = start();
    engine.show(ON_ROAD);
    expect(ids()).not.toContain("route-line");

    loadStyle();
    expect(ids()).toEqual(["road", "one-way-arrows", "bridge", "route-edge", "route-driven", "route-line", "street-names"]);
  });

  it("replaces the old route instead of adding a second one", () => {
    const { engine, loadStyle } = start();
    loadStyle();
    engine.show(ON_ROAD);
    engine.show({ ...ON_ROAD, isRouteApproximate: true });
    expect(ids().filter((id) => id.startsWith("route"))).toEqual(["route-driven", "route-line"]);

    engine.show({ ...ON_ROAD, route: [] });
    expect(ids().filter((id) => id.startsWith("route"))).toEqual([]);
  });
});

describe("car on the street map", () => {
  const FIRST = { lat: 28.605, lng: 77.2, heading: 0 };
  const LATER = { lat: 28.61, lng: 77.205, heading: 90 };

  /** The second position comes four seconds after the first. */
  function drive() {
    const t = start();
    t.loadStyle();
    t.engine.show(ON_ROAD);
    t.engine.moveCar(FIRST);
    vi.advanceTimersByTime(4000);
    t.engine.moveCar(LATER);
    return t;
  }

  it("slides round the corner, turns, and leaves the driven part behind", () => {
    const { car } = drive();
    expect(car()?.at).toEqual([77.2, 28.605]);

    vi.advanceTimersByTime(1000);
    // Still on the road to the north. A straight line would already be further east.
    expect(car()?.at[0]).toBeCloseTo(77.2, 6);
    expect(car()?.at[1]).toBeGreaterThan(28.606);

    vi.advanceTimersByTime(3100);
    expect(car()?.at).toEqual([77.205, 28.61]);
    expect(car()?.rotation).toBe(90);
    const ahead = fake.sources.get("route-ahead")?.data.geometry.coordinates;
    expect(ahead).toHaveLength(2);
    expect(ahead?.[0]?.[0]).toBeCloseTo(77.205, 6);
    expect(fake.sources.get("route")?.data.geometry.coordinates).toHaveLength(3);
  });

  it("doesn't slide for people who want less motion", () => {
    isMotionReduced = true;
    const { car } = drive();
    expect(car()?.at).toEqual([77.205, 28.61]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("starts again at once when the trip starts again", () => {
    const { engine, car } = drive();
    vi.advanceTimersByTime(4100);
    engine.show({ ...ON_ROAD, route: [{ lat: 28.7, lng: 77.1 }, { lat: 28.6, lng: 77.2 }] });
    engine.moveCar({ lat: 28.7, lng: 77.1 });
    expect(car()?.at).toEqual([77.1, 28.7]);
  });

  it("stays where a person moved the map, until the car is centred again", () => {
    const { engine, car } = drive();
    vi.advanceTimersByTime(4100);
    const { fitted } = fake;
    fake.handlers.get("movestart")?.({});
    expect(onUserMove).not.toHaveBeenCalled();
    fake.handlers.get("movestart")?.({ originalEvent: new Event("mousedown") });
    expect(onUserMove).toHaveBeenCalledTimes(1);
    engine.show({ ...ON_ROAD });
    expect(fake.fitted).toBe(fitted);
    expect(fake.centre).toBeUndefined();

    engine.centreOnCar();
    expect(fake.centre).toEqual([77.205, 28.61]);
    engine.moveCar({ lat: 28.61, lng: 77.21, heading: 90 });
    vi.advanceTimersByTime(4100);
    expect(fake.centre).toEqual(car()?.at);
    expect(fake.centre).toEqual([77.21, 28.61]);
  });

  it("stops when the page closes", () => {
    const { engine } = drive();
    vi.advanceTimersByTime(500);
    engine.destroy();
    expect(fake.isRemoved).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("goes away when there is no car any more", () => {
    const { engine, car } = drive();
    engine.moveCar(undefined);
    expect(car()?.isRemoved).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
    expect(fake.sources.get("route-ahead")?.data.geometry.coordinates).toHaveLength(3);
  });
});
