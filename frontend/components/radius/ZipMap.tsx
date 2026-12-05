"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import type { LatLng, Unit } from "@/lib/geo";
import {
  emptyBounds,
  extendBounds,
  makeProjection,
  polygonsToPath,
  type Bounds,
} from "@/lib/map-view";
import { MAP_SHAPE_LIMIT } from "@/lib/site";
import { MapControls } from "./MapControls";
import { MapLegend } from "./MapLegend";
import { MapTooltip, type MapTooltipHandle } from "./MapTooltip";
import { RingsAndPins, ZipLabels, ZipPoints, ZipShapes } from "./MapLayers";
import { useMapView, type Pt } from "./useMapView";
import type { ZipSearch } from "./useZipSearch";

/** Extra miles around a single ZIP when the table asks the map to show it. */
const FOCUS_MARGIN_MI = 1.5;

type Props = {
  search: ZipSearch;
  excluded: ReadonlySet<string>;
  unit: Unit;
  rings: readonly number[];
  picking: boolean;
  /** ZIP to show (from the table), with a counter so the same ZIP can be asked twice. */
  focus: { zip: string; n: number } | null;
  hoverZip: string | null;
  onToggleZip: (zip: string) => void;
  onPick: (point: LatLng) => void;
  onPickMode: (on: boolean) => void;
};

/** Interactive SVG map of the radius search. The results table is its accessible equivalent. */
export function ZipMap(p: Props) {
  const { points, ringsMiles, hits, nearby, shapes } = p.search;
  const svgRef = useRef<SVGSVGElement>(null);
  const tipRef = useRef<MapTooltipHandle>(null);
  const multi = points.length > 1;
  const colors = multi ? p.search.centerColors : null;
  const origin = points[0] ?? { lat: 39.8, lng: -98.6 };
  const proj = useMemo(() => makeProjection(origin), [origin.lat, origin.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  const byZip = useMemo(() => new Map(hits.map((h) => [h.zip.zip, h])), [hits]);

  const areaCount = hits.filter((h) => h.zip.type === "area").length;
  const pointsOnly = !shapes || areaCount > MAP_SHAPE_LIMIT;
  const shownNearby =
    !pointsOnly && areaCount + nearby.length <= MAP_SHAPE_LIMIT ? nearby : [];
  const areaDots = useMemo(
    () =>
      new Set(
        hits
          .filter(
            (h) =>
              h.zip.type === "area" && (pointsOnly || !shapes?.has(h.zip.zip)),
          )
          .map((h) => h.zip.zip),
      ),
    [hits, pointsOnly, shapes],
  );

  const home = useMemo((): Bounds => {
    const outer = ringsMiles[ringsMiles.length - 1] ?? 0;
    let b = emptyBounds();
    for (const c of points) {
      const [x, y] = proj.project([c.lng, c.lat]);
      b = extendBounds(b, x, y, proj.miles(outer) * 1.04);
    }
    return b;
  }, [points, ringsMiles, proj]);

  const onTap = (zip: string | null, at: Pt) => {
    if (p.picking) {
      const ll = proj.unproject(at.x, at.y);
      p.onPick({
        lat: Math.round(ll.lat * 1e4) / 1e4,
        lng: Math.round(ll.lng * 1e4) / 1e4,
      });
      p.onPickMode(false);
      return;
    }
    if (zip && byZip.has(zip)) p.onToggleZip(zip);
  };
  const map = useMapView(svgRef, onTap);
  const { fit } = map;

  // Fit when the centers or rings change (not when ZIPs are excluded).
  const fitKey = `${points.map((c) => `${c.lat},${c.lng}`).join("|")}#${ringsMiles.join(",")}`;
  useEffect(() => {
    if (points.length) fit(home, false);
  }, [fitKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Zoom to one ZIP when the table asks for it.
  useEffect(() => {
    const hit = p.focus && byZip.get(p.focus.zip);
    if (!hit) return;
    const [x, y] = proj.project([hit.zip.lng, hit.zip.lat]);
    let b = extendBounds(emptyBounds(), x, y, proj.miles(FOCUS_MARGIN_MI));
    for (const poly of shapes?.get(hit.zip.zip) ?? []) {
      for (const [lng, lat] of poly[0]) {
        const q = proj.project([lng, lat]);
        b = extendBounds(b, q[0], q[1]);
      }
    }
    fit(b);
  }, [p.focus]); // eslint-disable-line react-hooks/exhaustive-deps

  const resetView = useCallback(() => {
    p.onPickMode(false);
    tipRef.current?.hide();
    if (points.length) fit(home);
  }, [p, points.length, fit, home]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && resetView();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [resetView]);

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (map.handlers.onPointerMove(e)) return tipRef.current?.hide();
    if (e.pointerType !== "mouse") return;
    const zip =
      e.target instanceof Element ? e.target.getAttribute("data-z") : null;
    const hit = zip ? byZip.get(zip) : undefined;
    if (hit) tipRef.current?.show(hit, e.clientX, e.clientY);
    else tipRef.current?.hide();
  };

  const hl = p.hoverZip ?? p.focus?.zip ?? null;
  const hlHit = hl ? byZip.get(hl) : undefined;
  const hlShape = hlHit && !pointsOnly ? shapes?.get(hlHit.zip.zip) : undefined;
  const ringLabels = p.rings.map((r) => `${r} ${p.unit}`);
  const svgClass = `zmap${p.picking ? " pick" : ""}`;

  return (
    <div className="mapbox">
      <svg
        ref={svgRef}
        className={svgClass}
        viewBox={map.view.map((n) => n.toFixed(1)).join(" ")}
        role="img"
        aria-label="Map of the ZIP codes in the search radius. Use the results table to include or exclude ZIP codes."
        {...map.handlers}
        onPointerMove={onMove}
        onPointerLeave={() => tipRef.current?.hide()}
      >
        <ZipShapes
          hits={hits}
          nearby={shownNearby}
          shapes={shapes}
          excluded={p.excluded}
          colors={colors}
          proj={proj}
          pointsOnly={pointsOnly}
        />
        {hlShape ? (
          <path d={polygonsToPath(hlShape, proj)} className="zp-hl" />
        ) : null}
        <RingsAndPins
          points={points}
          ringsMiles={ringsMiles}
          ringLabels={ringLabels}
          colors={colors}
          proj={proj}
          scale={map.scale}
        />
        <ZipPoints
          hits={hits}
          excluded={p.excluded}
          colors={colors}
          proj={proj}
          scale={map.scale}
          areaDots={areaDots}
        />
        <ZipLabels hits={hits} proj={proj} scale={map.scale} />
      </svg>
      <MapControls
        picking={p.picking}
        onZoom={(f) => map.zoomBy(f)}
        onFit={resetView}
        onPickMode={p.onPickMode}
      />
      <MapLegend colors={colors} ringLabels={ringLabels} />
      <p className="ov ov-bl mapnote">
        {p.picking
          ? "Click the map to place the center"
          : pointsOnly && shapes
            ? "Many ZIPs: shown as points"
            : "Click a ZIP to remove it or add it back"}
      </p>
      <MapTooltip ref={tipRef} unit={p.unit} excluded={p.excluded} />
    </div>
  );
}
