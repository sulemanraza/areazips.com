"use client";

import { memo, useMemo } from "react";
import type { LatLng } from "@/lib/geo";
import type { ZipHit, ZipRecord } from "@/lib/inclusion";
import {
  pickLabels,
  ringLabelObstacles,
  type LabelCandidate,
} from "@/lib/map-labels";
import type { Projection } from "@/lib/map-view";
import {
  LABEL_MIN_ZOOM,
  PIN_PATH,
  PO_HALF_PX,
  RING_LABEL_GAP_PX,
  RING_LABEL_PX,
  ZIP_LABEL_PX,
} from "@/lib/map-style";
import { centerColorClass, hitColorClass } from "@/lib/search-view";
import type { RingInfo } from "./useZipSearch";

/** SVG path "d" of a ZIP shape, or null if none is drawn (cached per shapes + projection in ZipMap). */
export type PathOf = (zip: string) => string | null;

type ShapeProps = {
  /** Area ZIP hits. */
  area: readonly ZipHit[];
  nearby: readonly ZipRecord[];
  pathOf: PathOf;
  excluded: ReadonlySet<string>;
  /** Center colors when there are several centers, else null (ring colors). */
  colors: readonly number[] | null;
};

/**
 * ZIP shapes for area hits and grey neighbors. Memoized, and path strings come
 * from a cache: panning only changes the viewBox, and excluding a ZIP only changes classes.
 */
export const ZipShapes = memo(function ZipShapes(p: ShapeProps) {
  return (
    <g>
      {p.nearby.map((z) => {
        const d = p.pathOf(z.zip);
        return d ? <path key={z.zip} d={d} className="zp" /> : null;
      })}
      {p.area.map((h) => {
        const d = p.pathOf(h.zip.zip);
        if (!d) return null;
        const off = p.excluded.has(h.zip.zip) ? " off" : "";
        return (
          <path
            key={h.zip.zip}
            d={d}
            data-z={h.zip.zip}
            className={`zp on ${hitColorClass(h, p.colors)}${off}`}
          />
        );
      })}
    </g>
  );
});

type PointProps = {
  /** PO Box / unique hits (squares). */
  po: readonly ZipHit[];
  /** Area hits without a drawn shape (dots). */
  dots: readonly ZipHit[];
  excluded: ReadonlySet<string>;
  colors: readonly number[] | null;
  proj: Projection;
  scale: number;
};

/** Half the side of a PO Box square, in screen pixels. */

/** PO Box / unique ZIPs as squares, plus area ZIPs that have no shape drawn (dots). */
export const ZipPoints = memo(function ZipPoints({
  po,
  dots,
  excluded,
  colors,
  proj,
  scale,
}: PointProps) {
  return (
    <g>
      {[...dots, ...po].map((h) => {
        const isPo = h.zip.type === "po";
        const [x, y] = proj.project([h.zip.lng, h.zip.lat]);
        const off = excluded.has(h.zip.zip) ? " off" : "";
        if (isPo) {
          // Square, not a dot: PO Box ZIPs must be clear without relying on color.
          const half = PO_HALF_PX * scale;
          return (
            <rect
              key={h.zip.zip}
              x={x - half}
              y={y - half}
              width={2 * half}
              height={2 * half}
              strokeWidth={1.5 * scale}
              data-z={h.zip.zip}
              className={`on po${off}`}
            />
          );
        }
        const cls = `pt ${hitColorClass(h, colors)}`;
        return (
          <circle
            key={h.zip.zip}
            cx={x}
            cy={y}
            r={4 * scale}
            strokeWidth={1.5 * scale}
            data-z={h.zip.zip}
            className={`on ${cls}${off}`}
          />
        );
      })}
    </g>
  );
});

/**
 * ZIP code labels on area hits, only when zoomed in. Labels that would overlap
 * are hidden (bigger, then closer ZIPs win); zooming in brings them back.
 */
export const ZipLabels = memo(function ZipLabels({
  area,
  points,
  rings,
  proj,
  scale,
  zoom,
}: {
  area: readonly ZipHit[];
  /** Centers and rings: ZIP labels never sit under a ring label ("10 mi"). */
  points: readonly LatLng[];
  rings: readonly RingInfo[];
  proj: Projection;
  scale: number;
  /** Web-map zoom of the view (same scale as the street map). */
  zoom: number;
}) {
  const candidates = useMemo<LabelCandidate[]>(
    () =>
      area.map((h) => {
        const [x, y] = proj.project([h.zip.lng, h.zip.lat]);
        return {
          zip: h.zip.zip,
          x,
          y,
          landSqMi: h.zip.landSqMi,
          miles: h.miles,
        };
      }),
    [area, proj],
  );
  const show = zoom >= LABEL_MIN_ZOOM;
  const labels = useMemo(() => {
    if (!show) return [];
    const centers = points.map((c) => proj.project([c.lng, c.lat]));
    const ringBoxes = rings.map((r) => ({
      r: proj.miles(r.miles),
      label: r.label,
    }));
    const blocked = ringLabelObstacles(centers, ringBoxes, scale);
    return pickLabels(candidates, scale, blocked);
  }, [show, candidates, scale, points, rings, proj]);
  if (!show) return null;
  return (
    <g className="lbls">
      {labels.map(({ zip, x, y }) => {
        return (
          <text
            key={zip}
            x={x}
            y={y + 4 * scale}
            fontSize={ZIP_LABEL_PX * scale}
            strokeWidth={3 * scale}
            className="lbl"
          >
            {zip}
          </text>
        );
      })}
    </g>
  );
});

type RingProps = {
  points: readonly LatLng[];
  rings: readonly RingInfo[];
  colors: readonly number[] | null;
  proj: Projection;
  scale: number;
};

/** Ring circles with their distance label, and a pin at every center. */
export const RingsAndPins = memo(function RingsAndPins({
  points,
  rings,
  colors,
  proj,
  scale,
}: RingProps) {
  return (
    <g pointerEvents="none">
      {points.map((c, ci) => {
        const [x, y] = proj.project([c.lng, c.lat]);
        const multi = colors !== null;
        const k = colors ? centerColorClass(colors, ci) : "";
        return (
          <g key={`${c.lat},${c.lng},${ci}`}>
            {rings.map((ring, ri) => {
              const r = proj.miles(ring.miles);
              const cls = multi ? k : `r${ri}`;
              const dashed = multi && ri < rings.length - 1 ? " dashed" : "";
              return (
                <g key={ri} className={cls}>
                  <circle cx={x} cy={y} r={r} className={`ring${dashed}`} />
                  <text
                    x={x}
                    y={y - r - RING_LABEL_GAP_PX * scale}
                    fontSize={RING_LABEL_PX * scale}
                    strokeWidth={3 * scale}
                    className="lbl ring-lbl"
                  >
                    {ring.label}
                  </text>
                </g>
              );
            })}
            <g
              transform={`translate(${x} ${y}) scale(${scale})`}
              className={multi ? `pin ${k}` : "pin"}
            >
              <path d={PIN_PATH} className="pin-body" />
              <circle cx={0} cy={-20} r={6.5} className="pin-ring" />
              <circle cx={0} cy={-20} r={3.5} className="pin-dot" />
            </g>
          </g>
        );
      })}
    </g>
  );
});
