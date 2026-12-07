"use client";

// Loaded only when the user clicks "Street map" (React.lazy in StreetMapLayer.tsx),
// so MapLibre (~300 KB gzip) and its CSS are never part of the first page load.
import { prefersReducedMotion } from "@/lib/ui/browser-prefs";
import {
  AttributionControl,
  Map as MapLibreMap,
  setWorkerUrl,
  type GeoJSONSource,
  type StyleSpecification,
  type TransformStyleFunction,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { version as MAPLIBRE_VERSION } from "maplibre-gl/package.json";
import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from "react";
import { type Camera, type LngLatBox, type MapView } from "@/lib/map/map-view";
import { fitCamera, type FitRoom } from "@/lib/map/map-fit";
import type { LatLng } from "@/lib/search/geo";
import { STREET_MAP_STYLES } from "@/lib/site";
import { STREET_SOURCES, type StreetMapData } from "@/lib/map/street-map-data";
import type { MapEvents } from "./mapHandle";
import { fixStreetStyle } from "@/lib/map/street-style-fix";
import { addOverlay, setSelected } from "./streetLayers";
import { setLineHighlight } from "./streetLines";
import { forgetPoUnderPins, hidePoUnderPins } from "./streetPins";
import { bindEvents, isAbortError, useHighlight } from "./streetEvents";

/** Our own copy of the MapLibre worker (scripts/copy-vendor.mjs puts it in public/js/vendor/). */
const WORKER_URL = `/js/vendor/maplibre-gl-worker-${MAPLIBRE_VERSION}.mjs`;
const MOVE_MS = 250;

/** Camera moves the parent can ask for. */
export type StreetHandle = {
  zoomBy: (factor: number) => void;
  /** Fit `box` with `room` – the same rule as the SVG map (fitCamera). */
  fit: (box: LngLatBox, smooth: boolean, room: FitRoom) => void;
  getCamera: () => Camera | null;
  setCamera: (cam: Camera) => void;
};

type Props = MapEvents & {
  ref?: Ref<StreetHandle>;
  data: StreetMapData;
  /** Box to show when `homeKey` changes (a new search), with its room. */
  home: LngLatBox;
  homeKey: string;
  homeRoom: FitRoom;
  /** The SVG map's projection origin: both maps fit through the same view. */
  origin: LatLng;
  /** Where to open (the SVG map's camera when switching), else the home box. */
  camera: Camera | null;
  /** ZIP with the dark outline (table hover or "show on map"), or null. */
  hl: string | null;
  /** ZIP with the yellow outline, or null. */
  selected: string | null;
  /** Bulk distance line drawn thicker (table line number), or null. */
  hlLine: number | null;
  /** "Pick a point" mode: every click reports a point. */
  picking: boolean;
  /** Screen reader name of the map. */
  label: string;
  /** Detailed shape files in use (data-detail, for tests). */
  detailFiles: number;
  /** Last reported camera (data-zoom / data-bbox: same test hooks as the SVG map). */
  view: MapView | null;
};

// Our style fix only rewrites filter expressions, so the style keeps its type.
const transformStyle: TransformStyleFunction = (prev, next) =>
  fixStreetStyle(prev, next as never) as StyleSpecification;

/** Swallow MapLibre's AbortError (a replaced / cancelled update); log other errors, never leave the promise rejected. */
function ignoreAbort(e: unknown) {
  if (!isAbortError(e)) console.error(e);
}

const duration = () => (prefersReducedMotion() ? 0 : MOVE_MS);
const themeStyle = () =>
  STREET_MAP_STYLES[
    document.documentElement.dataset.theme === "dark" ? "dark" : "light"
  ];

/** Street map (MapLibre + OpenFreeMap) that looks and behaves like the SVG map. */
export default function StreetMap({ ref, ...p }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const [ready, setReady] = useState(false);
  // No WebGL2 (old browser, GPU blocked): MapLibre cannot start.
  const [failed, setFailed] = useState(false);
  const zoomGoal = useRef<number | null>(null);
  const latest = useRef(p);
  useEffect(() => {
    latest.current = p;
  });

  useEffect(() => {
    if (!boxRef.current) return;
    setWorkerUrl(WORKER_URL);
    const map = createMap(boxRef.current, latest.current);
    if (!map) {
      // Browser-only check (WebGL2), so it can only be known here.
      setFailed(true);
      return;
    }
    mapRef.current = map;
    // Only the required credit; zoom / fit / move-center are AreaZips' own buttons.
    map.addControl(new AttributionControl({ compact: false }), "bottom-left");
    bindEvents(map, latest);
    map.on("moveend", () => hidePoUnderPins(map, latest.current.data));
    // Overlay again after every style load (first load and theme switch).
    // After a lost WebGL context MapLibre restores its own copy of the style
    // (our sources included), so only add them when they are missing.
    map.on("style.load", () => {
      if (!map.getSource(STREET_SOURCES[0])) {
        addOverlay(map, latest.current.data);
        forgetPoUnderPins(map);
      }
      setReady(true);
    });
    // Lost context: MapLibre drops the style until it is restored; no updates meanwhile.
    map.on("webglcontextlost", () => setReady(false));
    map.on("webglcontextrestored", () => setReady(!!map.style));
    // Follow the site's light / dark switch with the matching base map.
    const themeWatch = new MutationObserver(() => {
      setReady(false);
      map.setStyle(themeStyle(), {
        diff: false,
        transformStyle,
      });
    });
    themeWatch.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => {
      themeWatch.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useImperativeHandle(ref, () => ({
    zoomBy(factor) {
      const map = mapRef.current;
      if (!map) return;
      // Quick clicks add up: start from where a running zoom will end.
      const next = (zoomGoal.current ?? map.getZoom()) - Math.log2(factor);
      zoomGoal.current = next;
      map.zoomTo(next, { duration: duration() });
      map.once("zoomend", () => {
        if (zoomGoal.current === next) zoomGoal.current = null;
      });
    },
    fit(box, smooth, room) {
      const map = mapRef.current;
      if (!map) return;
      map.resize(); // the box may have changed size (panels, full screen)
      const cam = cameraFor(map.getContainer(), box, room, latest.current);
      map.easeTo({ ...lngLatCamera(cam), duration: smooth ? duration() : 0 });
    },
    getCamera() {
      const map = mapRef.current;
      if (!map) return null;
      const { lat, lng } = map.getCenter();
      return { center: { lat, lng }, zoom: map.getZoom() };
    },
    setCamera(cam) {
      mapRef.current?.jumpTo({
        center: [cam.center.lng, cam.center.lat],
        zoom: cam.zoom,
      });
    },
  }));

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    for (const id of STREET_SOURCES) {
      // MapLibre 6: setData returns a promise that rejects with an AbortError
      // when a newer update replaces it or the map closes first. That is
      // expected, not a failure (it showed up as "Runtime AbortError" in dev).
      const source = map.getSource<GeoJSONSource>(id);
      void source?.setData(p.data[id] as GeoJSON.GeoJSON).catch(ignoreAbort);
    }
  }, [p.data, ready]);

  // Only when the squares or the pins change (not on hover / selection updates).
  useEffect(() => {
    const map = mapRef.current;
    if (ready && map) hidePoUnderPins(map, latest.current.data);
  }, [p.data.points, p.data.centers, ready]);

  useHighlight(mapRef, ready, p.hl);

  useEffect(() => {
    const map = mapRef.current;
    if (ready && map) setSelected(map, p.selected);
  }, [ready, p.selected]);

  useEffect(() => {
    const map = mapRef.current;
    if (ready && map) setLineHighlight(map, p.hlLine);
  }, [ready, p.hlLine]);

  // A new search shows its home box. Not on the first run: the map was just
  // created at the home box or at the camera it was opened with.
  const homeKey = p.homeKey;
  const firstHome = useRef(true);
  useEffect(() => {
    if (firstHome.current) {
      firstHome.current = false;
      return;
    }
    const map = mapRef.current;
    if (!homeKey || !map) return;
    const { home, homeRoom } = latest.current;
    map.jumpTo(
      lngLatCamera(
        cameraFor(map.getContainer(), home, homeRoom, latest.current),
      ),
    );
  }, [homeKey]);

  useEffect(() => {
    const canvas = mapRef.current?.getCanvas();
    if (canvas) canvas.style.cursor = p.picking ? "crosshair" : "";
  }, [p.picking]);

  // Outer box is ours (position in the map area); MapLibre styles only the inner one.
  return (
    <div
      className="street-map"
      data-status={failed ? "error" : ready ? "ready" : "loading"}
      data-hl-line={p.hlLine ?? ""}
      data-detail={p.detailFiles}
      data-zoom={p.view?.zoom.toFixed(2)}
      data-bbox={p.view?.bbox.map((n) => n.toFixed(5)).join(",")}
      role="region"
      aria-label={p.label}
    >
      <div ref={boxRef} className="street-canvas" />
      {failed ? (
        <p className="street-loading">
          The street map needs WebGL2, which this browser does not offer. Turn
          off “Street map” to use the plain map.
        </p>
      ) : null}
    </div>
  );
}

/** Camera that fits `box` in this map box: the SVG map's fit, as a camera. */
function cameraFor(
  el: HTMLElement,
  box: LngLatBox,
  room: FitRoom,
  p: Pick<Props, "origin">,
): Camera {
  return fitCamera(
    box,
    { w: el.clientWidth, h: el.clientHeight },
    room,
    p.origin,
  );
}

/** MapLibre camera options of a camera. */
const lngLatCamera = (cam: Camera) => ({
  center: [cam.center.lng, cam.center.lat] as [number, number],
  zoom: cam.zoom,
});

/** A new MapLibre map at the camera (switching maps) or its home fit, or null without WebGL2. */
function createMap(
  container: HTMLElement,
  p: Pick<Props, "camera" | "home" | "homeRoom" | "origin">,
): MapLibreMap | null {
  const cam = p.camera ?? cameraFor(container, p.home, p.homeRoom, p);
  try {
    return new MapLibreMap({
      container,
      style: themeStyle(),
      transformStyle,
      ...lngLatCamera(cam),
      attributionControl: false,
    });
  } catch (e) {
    if (e instanceof Error && e.name === "GPUInitializationError") return null;
    throw e;
  }
}
