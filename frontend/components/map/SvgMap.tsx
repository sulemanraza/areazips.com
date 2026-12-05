"use client";

import {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  type Ref,
} from "react";
import type { ZipRecord } from "@/lib/search/inclusion";
import {
  emptyBounds,
  extendBounds,
  makeProjection,
  cameraOfView,
  polygonsToPath,
  viewOfCamera,
  zipBox,
  type Bounds,
} from "@/lib/map/map-view";
import {
  FOCUS_MARGIN_MI,
  MAP_FALLBACK_CENTER,
  MAP_FIT_PADDING,
  MAP_SHAPE_LIMIT,
} from "@/lib/site";
import type { MapEvents, MapHandle } from "./mapHandle";
import { RingsAndPins, ZipLabels, ZipPoints, ZipShapes } from "./MapLayers";
import { useMapView, zipOf, type Pt } from "./useMapView";
import { useSvgDetail } from "./useSvgDetail";
import type { ZipSearch } from "@/components/radius/useZipSearch";

const NO_NEARBY: ZipRecord[] = [];

/** The SVG map's handle: the shared MapHandle plus the SVG for the PNG export. */
export type SvgMapHandle = MapHandle & { getSvg: () => SVGSVGElement | null };

type Props = MapEvents & {
  ref?: Ref<SvgMapHandle>;
  search: ZipSearch;
  excluded: ReadonlySet<string>;
  /** ZIP with the dark outline (table hover or "show on map"), or null. */
  hl: string | null;
  picking: boolean;
};

/** Interactive SVG map of the radius search (default map; drawing only, ZipMap owns the controls). */
export function SvgMap({ ref, ...p }: Props) {
  const { points, rings, colors, area, po, nearby, shapes } = p.search;
  const svgRef = useRef<SVGSVGElement>(null);
  const origin = points[0] ?? MAP_FALLBACK_CENTER;
  const proj = useMemo(() => makeProjection(origin), [origin]);

  const onTap = (zip: string | null, at: Pt) => {
    if (p.picking) p.onPickPoint(proj.unproject(at.x, at.y));
    else if (zip) p.onTapZip(zip);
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
      zoomBy: (factor) => map.zoomBy(factor),
      fitHome(smooth = true) {
        if (points.length) fit(home, smooth);
      },
      showZip(zip) {
        const hit = p.search.hits.find((h) => h.zip.zip === zip);
        if (!hit) return;
        // Same focus box as the street map, projected to SVG units.
        const [w, so, e, n] = zipBox(
          hit.zip,
          drawShapes?.get(zip),
          FOCUS_MARGIN_MI,
        );
        const [x0, y0] = proj.project([w, n]);
        const [x1, y1] = proj.project([e, so]);
        fit(extendBounds(extendBounds(emptyBounds(), x0, y0), x1, y1));
      },
      getCamera() {
        const w = svgRef.current?.clientWidth;
        return w ? cameraOfView(map.view, w, proj) : null;
      },
      setCamera(cam) {
        const el = svgRef.current;
        if (!el?.clientWidth) return;
        const px = { w: el.clientWidth, h: el.clientHeight };
        map.jump(viewOfCamera(cam, px, proj));
      },
      getSvg: () => svgRef.current,
    }),
    [map, points.length, fit, home, p.search.hits, proj, drawShapes],
  );

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (map.handlers.onPointerMove(e)) return p.onHover(null, 0, 0);
    if (e.pointerType !== "mouse") return;
    p.onHover(zipOf(e.target), e.clientX, e.clientY);
  };
  const hlPath = p.hl ? pathOf(p.hl) : null;

  return (
    <svg
      ref={svgRef}
      className={`zmap${p.picking ? " pick" : ""}`}
      data-detail={detail.files}
      data-zoom={detail.zoom.toFixed(2)}
      data-bbox={detail.bbox.map((n) => n.toFixed(5)).join(",")}
      viewBox={map.view.map((n) => n.toFixed(1)).join(" ")}
      role="img"
      aria-label="Map of the ZIP codes in the search radius. Use the results table to include or exclude ZIP codes."
      {...map.handlers}
      onPointerMove={onMove}
      onPointerLeave={() => p.onHover(null, 0, 0)}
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
        zoom={detail.zoom}
      />
    </svg>
  );
}
