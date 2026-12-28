// The only file that uses MapLibre. Load it with `import()` in the browser, so pages without a real map never download it.
import { addProtocol, GeoJSONSource, LngLatBounds, Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Protocol } from "pmtiles";
import type { MapPoint } from "../components/map-view";
import { createRoadPath, distanceMetres, findOnRoad, lookAhead, shortestTurn, type RoadPath } from "./road-path";

// MapLibre looks for this file next to its own script, but the bundler moves that script.
setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

// Lets a style use one big map file ("pmtiles://https://…/map.pmtiles"). Only the parts on the screen are read from it.
addProtocol("pmtiles", new Protocol().tile);

/** Space between the pins and the edge, in pixels. The credit is at the bottom. */
const PADDING = { top: 48, right: 48, bottom: 64, left: 48 };
/** A map as high as the screen has names or a button on it. */
const TALL_PADDING = { ...PADDING, top: 96, bottom: 112 };
const TALL_PX = 500;
/** Shows a whole city. */
const CITY_ZOOM = 10;
/** A single pin still shows the streets around it. */
const MAX_FIT_ZOOM = 15;
/** Close enough to see the streets around the car. */
const CAR_ZOOM = 14;

/** The whole route, and the part the car hasn't driven yet. */
const ROUTE = "route";
const AHEAD = "route-ahead";
const LAYERS = ["route-edge", "route-driven", "route-line"] as const;

/** The car slides until the next position should be there. */
const LONGEST_SLIDE_MS = 4000;
/** Without a road between them, places further apart than this are a new start and not a drive. */
const JUMP_METRES = 1000;
/** Changing the line for every frame is too much work, and nobody can see it. */
const LINE_EVERY_MS = 100;
/** Time for most of a turn. */
const TURN_MS = 150;

/** Reads a theme colour, because MapLibre doesn't know CSS variables. */
const themeColor = (element: HTMLElement, name: string) => getComputedStyle(element).getPropertyValue(name).trim();

const toLine = (points: MapPoint[]) => ({
  type: "Feature" as const,
  properties: {},
  geometry: { type: "LineString" as const, coordinates: points.map(({ lat, lng }) => [lng, lat]) },
});

export type MapPin = MapPoint & { id: string; text: string; className: string };
/** `heading`: degrees from north, clockwise. */
export type CarPlace = MapPoint & { heading?: number };

export type MapContent = {
  pins: MapPin[];
  /** Line from start to end. Empty = no line. */
  route: MapPoint[];
  /** Dashes the line. */
  isRouteApproximate: boolean;
  /** Middle of the map while there are no pins and no route. */
  centre?: MapPoint;
};

export type MapEngineOptions = {
  container: HTMLElement;
  styleUrl: string;
  onReady: () => void;
  /** The map description couldn't be loaded, so there is nothing to show. */
  onFail: () => void;
  /** A person moved or zoomed the map. */
  onUserMove: () => void;
};

export type MapEngine = {
  /** The pin of the car. Fill it with a picture that points up. */
  carElement: HTMLElement;
  /** Read by screen readers when the map gets the focus. */
  setLabel(label: string): void;
  /** Replaces the pins and the route. Then everything is shown, unless a person moved the map while a car drives. */
  show(content: MapContent): void;
  /** Slides the car to a new place, along the route when it can. undefined removes it. */
  moveCar(place: CarPlace | undefined): void;
  /** Goes to the car and stays with it until a person moves the map. */
  centreOnCar(): void;
  destroy(): void;
};

/** Throws when the browser can't draw the map, for example without WebGL2. */
export function createMapEngine({ container, styleUrl, onReady, onFail, onUserMove }: MapEngineOptions): MapEngine {
  const map = new MapLibreMap({
    container,
    style: styleUrl,
    // Always open, because the credit must stay visible.
    attributionControl: { compact: false },
    // Scrolling the page never gets stuck on the map.
    cooperativeGestures: true,
    dragRotate: false,
    touchPitch: false,
  });
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  map.addControl(new NavigationControl({ showCompass: false }), "top-right");

  let hasStyle = false;
  let content: MapContent = { pins: [], route: [], isRouteApproximate: false };
  let markers: Marker[] = [];

  /** ALL: everything fits. FREE: a person moved the map. CENTRING, then FOLLOW: the car is in the middle. */
  let camera: "ALL" | "FREE" | "CENTRING" | "FOLLOW" = "ALL";

  const carElement = document.createElement("div");
  // Pins are added again later, and the car must stay above them.
  carElement.style.zIndex = "1";
  let carMarker: Marker | undefined;
  /** What is on the screen now. `metres` is missing when the car isn't on the route. */
  let shown: { point: MapPoint; heading: number; metres?: number } | undefined;
  /** The last place we were told. */
  let target: CarPlace | undefined;
  let targetAt = 0;
  let path: RoadPath = createRoadPath([]);
  let frame = 0;
  let lineDrawnAt = 0;

  function drawRoute() {
    // Lines need the style. "style.load" calls this again.
    if (!hasStyle) return;
    LAYERS.filter((id) => map.getLayer(id)).forEach((id) => map.removeLayer(id));
    [ROUTE, AHEAD].filter((id) => map.getSource(id)).forEach((id) => map.removeSource(id));
    if (content.route.length < 2) return;

    map.addSource(ROUTE, { type: "geojson", data: toLine(content.route) });
    map.addSource(AHEAD, { type: "geojson", data: toLine(roadAhead()) });
    // Above every road and bridge, but under the names that come after them, so they stay readable. Some styles also have names below the roads.
    const { layers } = map.getStyle();
    const lastRoad = layers.findLastIndex((layer) => layer.type !== "symbol");
    const below = layers.find((layer, i) => i > lastRoad && layer.type === "symbol" && layer.layout?.["text-field"])?.id;
    const layout = { "line-cap": "round", "line-join": "round" } as const;
    const [edge, driven, line] = LAYERS;
    const color = themeColor(container, "--primary");
    const dashes = content.isRouteApproximate ? { "line-dasharray": [0.5, 2] } : {};
    if (!content.isRouteApproximate) {
      map.addLayer({ id: edge, type: "line", source: ROUTE, layout, paint: { "line-width": 9, "line-color": themeColor(container, "--background") } }, below);
    }
    map.addLayer({ id: driven, type: "line", source: ROUTE, layout, paint: { "line-width": 5, "line-color": color, "line-opacity": 0.35, ...dashes } }, below);
    map.addLayer({ id: line, type: "line", source: AHEAD, layout, paint: { "line-width": 5, "line-color": color, ...dashes } }, below);
  }

  const roadAhead = () => (shown?.metres === undefined ? undefined : lookAhead(path, shown.metres)?.ahead) ?? content.route;

  function shortenRoute(now: number) {
    lineDrawnAt = now;
    const source = map.getSource(AHEAD);
    if (source instanceof GeoJSONSource) source.setData(toLine(roadAhead()));
  }

  function fitAll() {
    // While a car drives, its own way matters. The other pins may be far away.
    const points = shown && content.route.length > 0 ? [...content.route, shown.point] : [...content.pins, ...content.route];
    if (points.length === 0) {
      if (content.centre) map.jumpTo({ center: [content.centre.lng, content.centre.lat], zoom: CITY_ZOOM });
      return;
    }
    const bounds = points.reduce((all, { lat, lng }) => all.extend([lng, lat]), new LngLatBounds());
    map.fitBounds(bounds, { padding: container.clientHeight > TALL_PX ? TALL_PADDING : PADDING, maxZoom: MAX_FIT_ZOOM, animate: false });
  }

  function placeCar(next: NonNullable<typeof shown>) {
    shown = next;
    const { lat, lng } = next.point;
    carMarker?.setLngLat([lng, lat]).setRotation(next.heading);
    if (camera === "FOLLOW") map.setCenter([lng, lat]);
  }

  const toShown = (place: CarPlace): NonNullable<typeof shown> => ({
    point: { lat: place.lat, lng: place.lng },
    heading: place.heading ?? shown?.heading ?? 0,
    metres: findOnRoad(path, place),
  });

  function jumpTo(place: CarPlace) {
    cancelAnimationFrame(frame);
    placeCar(toShown(place));
    shortenRoute(performance.now());
  }

  function slideTo(place: CarPlace, from: NonNullable<typeof shown>, lengthMs: number) {
    cancelAnimationFrame(frame);
    const startMetres = from.metres;
    const endMetres = startMetres === undefined ? undefined : findOnRoad(path, place, startMetres);
    const isOnRoad = startMetres !== undefined && endMetres !== undefined;
    if (!isOnRoad && distanceMetres(from.point, place) > JUMP_METRES) return jumpTo(place);

    const startedAt = performance.now();
    let lastAt = startedAt;
    function step(now: number) {
      const part = Math.min(1, Math.max(0, (now - startedAt) / lengthMs));
      if (part === 1) return jumpToEnd();
      const metres = isOnRoad ? startMetres + (endMetres - startMetres) * part : undefined;
      const road = metres === undefined ? undefined : lookAhead(path, metres);
      const point = road?.point ?? {
        lat: from.point.lat + (place.lat - from.point.lat) * part,
        lng: from.point.lng + (place.lng - from.point.lng) * part,
      };
      const heading = shown?.heading ?? 0;
      const turn = shortestTurn(heading, road?.heading ?? place.heading ?? heading);
      placeCar({ point, metres, heading: heading + turn * Math.min(1, (now - lastAt) / TURN_MS) });
      lastAt = now;
      if (now - lineDrawnAt >= LINE_EVERY_MS) shortenRoute(now);
      frame = requestAnimationFrame(step);
    }
    function jumpToEnd() {
      placeCar({ ...toShown(place), metres: endMetres });
      shortenRoute(performance.now());
    }
    frame = requestAnimationFrame(step);
  }

  map.once("style.load", () => {
    hasStyle = true;
    drawRoute();
  });
  map.once("load", onReady);
  // One missing tile is no reason to give up, but without a style there is no map.
  map.on("error", () => {
    if (!hasStyle) onFail();
  });
  // Only a mouse, a finger or a key has an original event. Our own moves have none.
  map.on("movestart", ({ originalEvent }) => {
    if (!originalEvent) return;
    camera = "FREE";
    onUserMove();
  });

  return {
    carElement,
    setLabel(label) {
      map.getCanvas().setAttribute("aria-label", label);
    },
    show(next) {
      content = next;
      markers.forEach((marker) => marker.remove());
      markers = next.pins.map(({ lat, lng, text, className }) => {
        const element = document.createElement("div");
        element.className = className;
        element.textContent = text;
        const marker = new Marker({ element }).setLngLat([lng, lat]).addTo(map);
        hideFromScreenReaders(element);
        return marker;
      });
      path = createRoadPath(next.route);
      if (target) jumpTo(target);
      drawRoute();
      if (!shown || camera === "ALL") fitAll();
    },
    moveCar(place) {
      const now = performance.now();
      if (!place) {
        cancelAnimationFrame(frame);
        carMarker?.remove();
        carMarker = shown = target = undefined;
        camera = "ALL";
        shortenRoute(now);
        return;
      }
      const from = shown;
      const sinceLastMs = now - targetAt;
      target = place;
      targetAt = now;
      if (!from || !carMarker) {
        carMarker = new Marker({ element: carElement }).setLngLat([place.lng, place.lat]).addTo(map);
        hideFromScreenReaders(carElement);
        jumpTo(place);
        if (camera === "ALL") fitAll();
      } else if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
        jumpTo(place);
      } else {
        slideTo(place, from, Math.min(LONGEST_SLIDE_MS, sinceLastMs));
      }
    },
    centreOnCar() {
      if (!shown) return;
      camera = "CENTRING";
      map.once("moveend", () => {
        if (camera === "CENTRING") camera = "FOLLOW";
      });
      map.easeTo({ center: [shown.point.lng, shown.point.lat], zoom: Math.max(map.getZoom(), CAR_ZOOM) });
      map.getCanvas().focus();
    },
    destroy() {
      cancelAnimationFrame(frame);
      map.remove();
    },
  };
}

/** The list below the map has the same pins with their names. */
function hideFromScreenReaders(element: HTMLElement) {
  element.setAttribute("aria-hidden", "true");
  element.removeAttribute("aria-label");
  element.removeAttribute("role");
}
