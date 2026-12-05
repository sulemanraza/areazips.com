"use client";

// Loaded only when the user clicks "Street map" (React.lazy in ZipMap.tsx),
// so MapLibre (~300 KB gzip) and its CSS are never part of the first page load.
import {
  AttributionControl,
  Map as MapLibreMap,
  NavigationControl,
  setWorkerUrl,
  type ExpressionSpecification,
  type GeoJSONSource,
  type MapLayerMouseEvent,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { version as MAPLIBRE_VERSION } from "maplibre-gl/package.json";
import { useEffect, useRef, useState } from "react";
import type { streetMapData } from "@/lib/street-map-data";
import { STREET_MAP_STYLE_URL } from "@/lib/site";

/** Our own copy of the MapLibre worker (scripts/copy-vendor.mjs puts it in public/vendor/). */
const WORKER_URL = `/vendor/maplibre-gl-worker-${MAPLIBRE_VERSION}.mjs`;

type Data = ReturnType<typeof streetMapData>;
type Props = {
  data: Data;
  /** [west, south, east, north] to show when the search changes. */
  bounds: [number, number, number, number];
  onToggleZip: (zip: string, excluded: boolean) => void;
  /** Called after every move with the zoom and the visible box (for detailed shapes). */
  onView: (view: MapView) => void;
  /** Detailed shape files in use (data-detail, for tests). */
  detailFiles: number;
};

export type MapView = { zoom: number; bbox: [number, number, number, number] };

const SOURCES = ["shapes", "points", "rings", "centers"] as const;

/** Colors from the design tokens, read once when the map starts. */
function palette() {
  const css = getComputedStyle(document.documentElement);
  const v = (name: string) => css.getPropertyValue(name).trim();
  const slots = Array.from({ length: 10 }, (_, i) => v(`--c${i + 1}`));
  const bySlot = [
    "match",
    ["get", "slot"],
    ...slots.flatMap((c, i) => [i + 1, c]),
    slots[0],
  ] as unknown as ExpressionSpecification; // MapLibre's match type is too strict for a built list
  return {
    bySlot,
    excluded: v("--map-excluded"),
    pobox: v("--map-pobox"),
    white: "#ffffff",
    center: v("--amber"),
    brand: v("--brand-mark"),
  };
}

function addLayers(map: MapLibreMap, data: Data) {
  const c = palette();
  const hitColor: ExpressionSpecification = [
    "case",
    ["get", "off"],
    c.excluded,
    ["get", "po"],
    c.pobox,
    c.bySlot,
  ];
  for (const id of SOURCES)
    map.addSource(id, { type: "geojson", data: data[id] as GeoJSON.GeoJSON });
  map.addLayer({
    id: "zip-fill",
    type: "fill",
    source: "shapes",
    paint: { "fill-color": hitColor, "fill-opacity": 0.32 },
  });
  map.addLayer({
    id: "zip-line",
    type: "line",
    source: "shapes",
    paint: { "line-color": hitColor, "line-width": 1.2 },
  });
  map.addLayer({
    id: "rings",
    type: "line",
    source: "rings",
    paint: { "line-color": c.bySlot, "line-width": 2.5 },
  });
  map.addLayer({
    id: "zip-pts",
    type: "circle",
    source: "points",
    paint: {
      "circle-radius": 5,
      "circle-color": hitColor,
      "circle-stroke-color": c.white,
      "circle-stroke-width": 1.5,
    },
  });
  map.addLayer({
    id: "centers",
    type: "circle",
    source: "centers",
    paint: {
      "circle-radius": 7,
      "circle-color": c.center,
      "circle-stroke-color": c.brand,
      "circle-stroke-width": 3,
    },
  });
}

/** Street map (MapLibre + OpenFreeMap tiles) with the same ZIPs, rings and centers as the SVG map. */
export default function StreetMap({
  data,
  bounds,
  onToggleZip,
  onView,
  detailFiles,
}: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const [ready, setReady] = useState(false);
  const latest = useRef({ data, onToggleZip, onView });
  useEffect(() => {
    latest.current = { data, onToggleZip, onView };
  });

  useEffect(() => {
    if (!boxRef.current) return;
    setWorkerUrl(WORKER_URL);
    const map = new MapLibreMap({
      container: boxRef.current,
      style: STREET_MAP_STYLE_URL,
      bounds,
      fitBoundsOptions: { padding: 24 },
      attributionControl: false,
    });
    mapRef.current = map;
    map.addControl(new NavigationControl({ showCompass: false }), "top-left");
    // Bottom left: the "Street map" switch sits bottom right. Always open (OSM credit rules).
    map.addControl(new AttributionControl({ compact: false }), "bottom-left");
    const report = () => {
      const b = map.getBounds();
      latest.current.onView({
        zoom: map.getZoom(),
        bbox: [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()],
      });
    };
    map.on("load", () => {
      addLayers(map, latest.current.data);
      setReady(true);
      report();
    });
    map.on("moveend", report);
    const toggle = (e: MapLayerMouseEvent) => {
      const f = e.features?.[0]?.properties;
      if (f?.zip) latest.current.onToggleZip(String(f.zip), !f.off);
    };
    for (const layer of ["zip-fill", "zip-pts"]) {
      map.on("click", layer, toggle);
      map.on(
        "mouseenter",
        layer,
        () => (map.getCanvas().style.cursor = "pointer"),
      );
      map.on("mouseleave", layer, () => (map.getCanvas().style.cursor = ""));
    }
    return () => {
      map.remove();
      mapRef.current = null;
    };
    // The map is made once; data and bounds updates are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    for (const id of SOURCES)
      (map.getSource(id) as GeoJSONSource).setData(data[id] as GeoJSON.GeoJSON);
  }, [data, ready]);

  const boundsKey = bounds.join(",");
  useEffect(() => {
    mapRef.current?.fitBounds(bounds, { padding: 24, duration: 0 });
    // Compare by value: a new array with the same numbers is not a move.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boundsKey]);

  // Outer box is ours (position in the map area); MapLibre styles only the inner one.
  return (
    <div
      className="street-map"
      data-status={ready ? "ready" : "loading"}
      data-detail={detailFiles}
      role="region"
      aria-label="Street map of the search area (the results table lists the same ZIP codes)"
    >
      <div ref={boxRef} className="street-canvas" />
    </div>
  );
}
