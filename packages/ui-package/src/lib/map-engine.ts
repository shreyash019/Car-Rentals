// The only file that uses MapLibre. Load it with `import()` in the browser, so pages without a real map never download it.
import { LngLatBounds, Map as MapLibreMap, Marker, NavigationControl, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { MapPoint } from "../components/map-view";

// MapLibre looks for this file next to its own script, but the bundler moves that script.
setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

/** Space between the pins and the edge, in pixels. The credit is at the bottom. */
const PADDING = { top: 48, right: 48, bottom: 64, left: 48 };
/** A single pin still shows the streets around it. */
const MAX_FIT_ZOOM = 15;

const ROUTE = "route";

/** Reads a theme colour, because MapLibre doesn't know CSS variables. */
const themeColor = (element: HTMLElement, name: string) => getComputedStyle(element).getPropertyValue(name).trim();

export type MapPin = MapPoint & { id: string; text: string; className: string };

export type MapContent = {
  pins: MapPin[];
  /** Line from start to end. Empty = no line. */
  route: MapPoint[];
  /** Dashes the line. */
  isRouteApproximate: boolean;
};

export type MapEngineOptions = {
  container: HTMLElement;
  styleUrl: string;
  /** Read by screen readers when the map gets the focus. */
  label: string;
  onReady: () => void;
  /** The map description couldn't be loaded, so there is nothing to show. */
  onFail: () => void;
};

export type MapEngine = {
  /** Replaces the pins and the route, and moves the map so everything fits. */
  show(content: MapContent): void;
  destroy(): void;
};

/** Throws when the browser can't draw the map, for example without WebGL2. */
export function createMapEngine({ container, styleUrl, label, onReady, onFail }: MapEngineOptions): MapEngine {
  const map = new MapLibreMap({
    container,
    style: styleUrl,
    // Always open, because the credit must stay visible.
    attributionControl: { compact: false },
    // Scrolling the page never gets stuck on the map.
    cooperativeGestures: true,
    dragRotate: false,
    touchPitch: false,
    locale: { "Map.Title": label },
  });
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  map.addControl(new NavigationControl({ showCompass: false }), "top-right");

  let hasStyle = false;
  let content: MapContent = { pins: [], route: [], isRouteApproximate: false };
  let markers: Marker[] = [];

  function drawRoute() {
    // Lines need the style. "style.load" calls this again.
    if (!hasStyle) return;
    const layers = [`${ROUTE}-edge`, `${ROUTE}-line`] as const;
    layers.filter((id) => map.getLayer(id)).forEach((id) => map.removeLayer(id));
    if (map.getSource(ROUTE)) map.removeSource(ROUTE);
    if (content.route.length < 2) return;

    const coordinates = content.route.map(({ lat, lng }) => [lng, lat]);
    map.addSource(ROUTE, { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "LineString", coordinates } } });
    // Under the names, so they stay readable. Arrows are symbols too, but they are below the bridges, which would hide the route.
    const below = map.getStyle().layers.find((layer) => layer.type === "symbol" && layer.layout?.["text-field"])?.id;
    const layout = { "line-cap": "round", "line-join": "round" } as const;
    const [edge, line] = layers;
    if (!content.isRouteApproximate) {
      map.addLayer({ id: edge, type: "line", source: ROUTE, layout, paint: { "line-width": 9, "line-color": themeColor(container, "--primary-foreground") } }, below);
    }
    const dashes = content.isRouteApproximate ? { "line-dasharray": [0.5, 2] } : {};
    map.addLayer({ id: line, type: "line", source: ROUTE, layout, paint: { "line-width": 5, "line-color": themeColor(container, "--primary"), ...dashes } }, below);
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

  return {
    show(next) {
      content = next;
      markers.forEach((marker) => marker.remove());
      markers = next.pins.map(({ lat, lng, text, className }) => {
        const element = document.createElement("div");
        element.className = className;
        element.textContent = text;
        const marker = new Marker({ element }).setLngLat([lng, lat]).addTo(map);
        // The list below the map has the same pins with their names.
        element.setAttribute("aria-hidden", "true");
        element.removeAttribute("aria-label");
        element.removeAttribute("role");
        return marker;
      });
      drawRoute();
      const points = [...next.pins, ...next.route];
      if (points.length === 0) return;
      const bounds = points.reduce((all, { lat, lng }) => all.extend([lng, lat]), new LngLatBounds());
      map.fitBounds(bounds, { padding: PADDING, maxZoom: MAX_FIT_ZOOM, animate: false });
    },
    destroy: () => map.remove(),
  };
}
