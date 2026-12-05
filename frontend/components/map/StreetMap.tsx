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
  type MapLayerMouseEvent,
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
import type { Camera, LngLatBox, MapView } from "@/lib/map/map-view";
import { STREET_MAP_STYLES } from "@/lib/site";
import { STREET_SOURCES, type StreetMapData } from "@/lib/map/street-map-data";
import type { MapEvents } from "./mapHandle";
import { fixStreetStyle } from "@/lib/map/street-style-fix";
import { addOverlay, setSelected, ZIP_LAYERS } from "./streetLayers";

/** Our own copy of the MapLibre worker (scripts/copy-vendor.mjs puts it in public/js/vendor/). */
const WORKER_URL = `/js/vendor/maplibre-gl-worker-${MAPLIBRE_VERSION}.mjs`;
const FIT_PADDING_PX = 24;
const MOVE_MS = 250;

/** Camera moves the parent can ask for. */
export type StreetHandle = {
  zoomBy: (factor: number) => void;
  fit: (box: LngLatBox, smooth: boolean) => void;
  getCamera: () => Camera | null;
  setCamera: (cam: Camera) => void;
};

type Props = MapEvents & {
  ref?: Ref<StreetHandle>;
  data: StreetMapData;
  /** Box to show when `homeKey` changes (a new search). */
  home: LngLatBox;
  homeKey: string;
  /** Where to open (the SVG map's camera when switching), else the home box. */
  camera: Camera | null;
  /** ZIP with the dark outline (table hover or "show on map"), or null. */
  hl: string | null;
  /** ZIP with the yellow outline, or null. */
  selected: string | null;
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

/** Swallow MapLibre's AbortError (a replaced / cancelled update); other errors still surface. */
function ignoreAbort(e: unknown) {
  if (!(e instanceof Error && e.name === "AbortError")) throw e;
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
  const zoomGoal = useRef<number | null>(null);
  const latest = useRef(p);
  useEffect(() => {
    latest.current = p;
  });

  useEffect(() => {
    if (!boxRef.current) return;
    setWorkerUrl(WORKER_URL);
    const cam = latest.current.camera;
    const map = new MapLibreMap({
      container: boxRef.current,
      style: themeStyle(),
      transformStyle,
      ...(cam
        ? { center: [cam.center.lng, cam.center.lat], zoom: cam.zoom }
        : {
            bounds: latest.current.home,
            fitBoundsOptions: { padding: FIT_PADDING_PX },
          }),
      attributionControl: false,
    });
    mapRef.current = map;
    // Only the required credit; zoom / fit / move-center are AreaZips' own buttons.
    map.addControl(new AttributionControl({ compact: false }), "bottom-left");
    bindEvents(map, latest);
    // Overlay again after every style load (first load and theme switch).
    map.on("style.load", () => {
      addOverlay(map, latest.current.data);
      setReady(true);
    });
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
    fit(box, smooth) {
      const map = mapRef.current;
      if (!map) return;
      map.resize(); // the box may have changed size (panels, full screen)
      map.fitBounds(box, {
        padding: FIT_PADDING_PX,
        duration: smooth ? duration() : 0,
      });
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
      void (map.getSource(id) as GeoJSONSource)
        .setData(p.data[id] as GeoJSON.GeoJSON)
        .catch(ignoreAbort);
    }
  }, [p.data, ready]);

  useHighlight(mapRef, ready, p.hl);

  useEffect(() => {
    const map = mapRef.current;
    if (ready && map) setSelected(map, p.selected);
  }, [ready, p.selected]);

  // A new search shows its home box. Not on the first run: the map was just
  // created at the home box or at the camera it was opened with.
  const homeKey = p.homeKey;
  const firstHome = useRef(true);
  useEffect(() => {
    if (firstHome.current) {
      firstHome.current = false;
      return;
    }
    if (!homeKey) return;
    mapRef.current?.fitBounds(latest.current.home, {
      padding: FIT_PADDING_PX,
      duration: 0,
    });
  }, [homeKey]);

  useEffect(() => {
    const canvas = mapRef.current?.getCanvas();
    if (canvas) canvas.style.cursor = p.picking ? "crosshair" : "";
  }, [p.picking]);

  // Outer box is ours (position in the map area); MapLibre styles only the inner one.
  return (
    <div
      className="street-map"
      data-status={ready ? "ready" : "loading"}
      data-detail={p.detailFiles}
      data-zoom={p.view?.zoom.toFixed(2)}
      data-bbox={p.view?.bbox.map((n) => n.toFixed(5)).join(",")}
      role="region"
      aria-label={p.label}
    >
      <div ref={boxRef} className="street-canvas" />
    </div>
  );
}

/** Mouse and view events → the same callbacks the SVG map uses. */
function bindEvents(map: MapLibreMap, latest: { current: Props }) {
  const report = () => {
    const b = map.getBounds();
    latest.current.onView({
      zoom: map.getZoom(),
      bbox: [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()],
    });
  };
  map.on("load", report);
  map.on("moveend", report);
  const zipAt = (e: MapLayerMouseEvent) => {
    const zip = e.features?.[0]?.properties?.zip;
    return zip ? String(zip) : null;
  };
  const cursor = (c: string) => {
    if (!latest.current.picking) map.getCanvas().style.cursor = c;
  };
  for (const layer of ZIP_LAYERS) {
    map.on("mousemove", layer, (e) => {
      const zip = zipAt(e);
      cursor(zip ? "pointer" : "");
      const { clientX, clientY } = e.originalEvent;
      latest.current.onHover(zip, clientX, clientY);
    });
    map.on("mouseleave", layer, () => {
      cursor("");
      latest.current.onHover(null, 0, 0);
    });
    map.on("click", layer, (e) => {
      const zip = zipAt(e);
      if (zip && !latest.current.picking) latest.current.onTapZip(zip);
    });
  }
  // A click on no ZIP (or any click in "pick a point" mode) reports the point.
  map.on("click", (e) => {
    const onZip = map.queryRenderedFeatures(e.point, {
      layers: [...ZIP_LAYERS],
    }).length;
    if (latest.current.picking || !onZip) {
      latest.current.onTapPoint({ lat: e.lngLat.lat, lng: e.lngLat.lng });
    }
  });
}

/** Dark outline on one ZIP via feature-state: no data reload, no re-render. */
function useHighlight(
  mapRef: { current: MapLibreMap | null },
  ready: boolean,
  hl: string | null,
) {
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map || !hl) return;
    const target = { source: "shapes", id: hl };
    map.setFeatureState(target, { hl: true });
    return () => {
      if (map.getSource("shapes")) map.setFeatureState(target, { hl: false });
    };
  }, [mapRef, ready, hl]);
}
