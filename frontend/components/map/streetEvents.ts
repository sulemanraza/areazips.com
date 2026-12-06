"use client";

// Event wiring and the hover outline of the street map (split from StreetMap.tsx).
import type { Map as MapLibreMap, MapLayerMouseEvent } from "maplibre-gl";
import { useEffect } from "react";
import type { MapEvents } from "./mapHandle";
import { ZIP_LAYERS } from "./streetLayers";
import { LINE_MARKER_LAYER } from "./streetLines";

/** What the events read: the latest callbacks and "pick a point" mode. */
type Latest = { current: MapEvents & { picking: boolean } };

/** Mouse and view events → the same callbacks the SVG map uses. */
export function bindEvents(map: MapLibreMap, latest: Latest) {
  const report = () => {
    const b = map.getBounds();
    latest.current.onView({
      zoom: map.getZoom(),
      bbox: [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()],
    });
  };
  map.on("load", report);
  map.on("moveend", report);
  // MapLibre cancels tile / data work it no longer needs (fast moves, new
  // data, map removed) with an AbortError. With no "error" listener it logs
  // every one with console.error, which Next.js dev shows as "Runtime
  // AbortError". Cancelled work is not a failure: skip it, log the rest.
  map.on("error", (e) => {
    if (!isAbortError(e.error)) console.error(e.error);
  });
  // A few road shields of the base style have no picture in its sprite (e.g.
  // "us-interstate_5"); MapLibre then warns on every draw. A blank 1×1 image
  // draws the same (nothing) without the warning.
  map.setMissingStyleImageResolver((id) => {
    if (!map.hasImage(id))
      map.addImage(id, { width: 1, height: 1, data: new Uint8Array(4) });
  });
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
  // Numbered line markers (bulk distance), after the ZIP layers: the line's
  // card replaces the card of the ZIP under the marker.
  map.on("mousemove", LINE_MARKER_LAYER, (e) => {
    const n = Number(e.features?.[0]?.properties?.n);
    const { clientX, clientY } = e.originalEvent;
    latest.current.onHoverLine(n > 0 ? n : null, clientX, clientY);
  });
  map.on("mouseleave", LINE_MARKER_LAYER, () =>
    latest.current.onHoverLine(null, 0, 0),
  );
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
export function useHighlight(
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

/** True for a cancelled request / update (DOMException or Error named "AbortError"). */
export function isAbortError(e: unknown): boolean {
  return (
    typeof e === "object" &&
    e !== null &&
    (e as { name?: unknown }).name === "AbortError"
  );
}
