"use client";

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type Ref,
} from "react";
import { roundPoint, type LatLng, type Unit } from "@/lib/geo";
import {
  emptyBounds,
  extendBounds,
  makeProjection,
  polygonsToPath,
  type Bounds,
} from "@/lib/map-view";
import {
  MAP_FALLBACK_CENTER,
  MAP_FIT_PADDING,
  MAP_SHAPE_LIMIT,
} from "@/lib/site";
import { MapControls } from "./MapControls";
import { MapLegend } from "./MapLegend";
import { MapTooltip, type MapTooltipHandle } from "./MapTooltip";
import { RingsAndPins, ZipLabels, ZipPoints, ZipShapes } from "./MapLayers";
import { StreetMapLayer } from "./StreetMapLayer";
import { StreetToggle } from "./StreetToggle";
import { useMapView, zipOf, type Pt } from "./useMapView";
import { useSvgDetail } from "./useSvgDetail";
import type { ZipSearch } from "./useZipSearch";
import type { ZipRecord } from "@/lib/inclusion";

/** Extra miles around a single ZIP when the table asks the map to show it. */
const FOCUS_MARGIN_MI = 1.5;
const NO_NEARBY: ZipRecord[] = [];

/** What the results table may ask the map to do. */
export type ZipMapHandle = {
  showZip: (zip: string) => void;
  /** The SVG as drawn now (for the PNG export). */
  getSvg: () => SVGSVGElement | null;
};

type Props = {
  ref?: Ref<ZipMapHandle>;
  search: ZipSearch;
  excluded: ReadonlySet<string>;
  unit: Unit;
  picking: boolean;
  hoverZip: string | null;
  onToggleZip: (zip: string, excluded: boolean) => void;
  onPick: (point: LatLng) => void;
  onPickMode: (on: boolean) => void;
};

/** Interactive SVG map of the radius search. The results table is its accessible equivalent. */
export function ZipMap({ ref, ...p }: Props) {
  const { points, rings, colors, area, po, nearby, shapes } = p.search;
  const boxRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const tipRef = useRef<MapTooltipHandle>(null);
  // Last ZIP the table asked to show: keeps its outline after the zoom.
  const [shownZip, setShownZip] = useState<string | null>(null);
  // Street map (MapLibre) is off until the user asks for it.
  const [street, setStreet] = useState(false);
  const origin = points[0] ?? MAP_FALLBACK_CENTER;
  const proj = useMemo(() => makeProjection(origin), [origin]);
  const byZip = useMemo(
    () => new Map(p.search.hits.map((h) => [h.zip.zip, h])),
    [p.search.hits],
  );

  const onTap = (zip: string | null, at: Pt) => {
    if (p.picking) {
      p.onPick(roundPoint(proj.unproject(at.x, at.y)));
      p.onPickMode(false);
      return;
    }
    if (zip && byZip.has(zip)) p.onToggleZip(zip, !p.excluded.has(zip));
  };
  const map = useMapView(svgRef, onTap);
  const { fit } = map;
  // Zoomed in far enough: detailed shapes (ZIP3 files in view) for drawing.
  const detail = useSvgDetail(map.view, map.scale, proj, shapes);
  const drawShapes = detail.drawShapes;

  const pointsOnly = !shapes || area.length > MAP_SHAPE_LIMIT;
  const showNearby =
    !pointsOnly && area.length + nearby.length <= MAP_SHAPE_LIMIT;
  const shownNearby = showNearby ? nearby : NO_NEARBY;
  // One SVG path per drawn ZIP, built once per projection and result set
  // (panning only changes the viewBox, excluding only changes classes).
  const pathOf = useMemo(() => {
    const paths = new Map<string, string>();
    if (!pointsOnly) {
      const zips = [
        ...area.map((h) => h.zip.zip),
        ...shownNearby.map((z) => z.zip),
      ];
      for (const zip of zips) {
        const polys = drawShapes?.get(zip);
        if (polys) paths.set(zip, polygonsToPath(polys, proj));
      }
    }
    return (zip: string) => paths.get(zip) ?? null;
  }, [area, shownNearby, drawShapes, proj, pointsOnly]);
  const dots = useMemo(
    () => (pointsOnly ? area : area.filter((h) => !pathOf(h.zip.zip))),
    [area, pointsOnly, pathOf],
  );
  const home = useMemo((): Bounds => {
    const outer = rings[rings.length - 1]?.miles ?? 0;
    let b = emptyBounds();
    for (const c of points) {
      const [x, y] = proj.project([c.lng, c.lat]);
      b = extendBounds(b, x, y, proj.miles(outer) * MAP_FIT_PADDING);
    }
    return b;
  }, [points, rings, proj]);

  // Fit when the centers or rings change (not when ZIPs are excluded).
  useEffect(() => {
    if (points.length) fit(home, false);
  }, [home, points.length, fit]);

  useImperativeHandle(
    ref,
    () => ({
      showZip(zip) {
        const hit = byZip.get(zip);
        if (!hit) return;
        setShownZip(zip);
        const [x, y] = proj.project([hit.zip.lng, hit.zip.lat]);
        let b = extendBounds(emptyBounds(), x, y, proj.miles(FOCUS_MARGIN_MI));
        for (const poly of shapes?.get(zip) ?? []) {
          for (const [lng, lat] of poly[0]) {
            const q = proj.project([lng, lat]);
            b = extendBounds(b, q[0], q[1]);
          }
        }
        fit(b);
      },
      getSvg: () => svgRef.current,
    }),
    [byZip, proj, shapes, fit],
  );

  const { onPickMode, picking } = p;
  const resetView = useCallback(() => {
    onPickMode(false);
    tipRef.current?.hide();
    if (points.length) fit(home);
  }, [onPickMode, points.length, fit, home]);

  useEffect(() => {
    // Esc belongs to the map only while it is in use (focus inside it, or
    // move-center mode), so Esc in a text field or elsewhere keeps the view.
    const onKey = (e: KeyboardEvent) => {
      const inMap = boxRef.current?.contains(document.activeElement);
      if (e.key === "Escape" && (inMap || picking)) resetView();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [resetView, picking]);

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (map.handlers.onPointerMove(e)) return tipRef.current?.hide();
    if (e.pointerType !== "mouse") return;
    const zip = zipOf(e.target);
    const hit = zip ? byZip.get(zip) : undefined;
    if (hit) tipRef.current?.show(hit, e.clientX, e.clientY);
    else tipRef.current?.hide();
  };

  const hl = p.hoverZip ?? shownZip;
  const hlPath = hl && byZip.has(hl) ? pathOf(hl) : null;

  return (
    // tabIndex -1: a click on the map focuses it, so Esc can tell the map is in use.
    <div ref={boxRef} className="mapbox" tabIndex={-1}>
      <svg
        ref={svgRef}
        className={`zmap${p.picking ? " pick" : ""}`}
        data-detail={detail.files}
        viewBox={map.view.map((n) => n.toFixed(1)).join(" ")}
        role="img"
        aria-label="Map of the ZIP codes in the search radius. Use the results table to include or exclude ZIP codes."
        {...map.handlers}
        onPointerMove={onMove}
        onPointerLeave={() => tipRef.current?.hide()}
      >
        <ZipShapes
          area={area}
          nearby={shownNearby}
          pathOf={pathOf}
          excluded={p.excluded}
          colors={colors}
        />
        {hlPath ? <path d={hlPath} className="zp-hl" /> : null}
        <RingsAndPins
          points={points}
          rings={rings}
          colors={colors}
          proj={proj}
          scale={map.scale}
        />
        <ZipPoints
          po={po}
          dots={dots}
          excluded={p.excluded}
          colors={colors}
          proj={proj}
          scale={map.scale}
        />
        <ZipLabels
          area={area}
          points={points}
          rings={rings}
          proj={proj}
          scale={map.scale}
        />
      </svg>
      {street ? (
        <StreetMapLayer
          search={p.search}
          excluded={p.excluded}
          onToggleZip={p.onToggleZip}
        />
      ) : (
        <>
          <MapControls
            picking={p.picking}
            onZoom={(f) => map.zoomBy(f)}
            onFit={resetView}
            onPickMode={p.onPickMode}
          />
          <p className="ov ov-bl mapnote">
            {p.picking
              ? "Click the map to place the center"
              : pointsOnly && shapes
                ? "Many ZIPs: shown as points"
                : "Click a ZIP to remove it or add it back"}
          </p>
        </>
      )}
      <MapLegend colors={colors} rings={rings} />
      <StreetToggle
        on={street}
        onChange={(on) => {
          setStreet(on);
          if (on) p.onPickMode(false);
        }}
      />
      <MapTooltip ref={tipRef} unit={p.unit} excluded={p.excluded} />
    </div>
  );
}
