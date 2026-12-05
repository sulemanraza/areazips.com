"use client";

import { memo } from "react";
import type { LatLng, Polygon } from "@/lib/geo";
import type { ZipHit, ZipRecord } from "@/lib/inclusion";
import { polygonsToPath, type Projection } from "@/lib/map-view";

/** Below this many SVG units per pixel, ZIP labels are shown (zoomed in enough). */
export const LABEL_MAX_SCALE = 0.75;

/**
 * CSS class for a hit's color: ring color with one center, center color with several.
 * `colors` maps a resolved center to its field index (so colors match the panel dots).
 */
export function hitColorClass(
  hit: ZipHit,
  colors: readonly number[] | null,
): string {
  return colors
    ? `k${colors[hit.centerIndex] ?? hit.centerIndex}`
    : `r${hit.ringIndex}`;
}

type ShapeProps = {
  hits: readonly ZipHit[];
  nearby: readonly ZipRecord[];
  shapes: Map<string, Polygon[]> | null;
  excluded: ReadonlySet<string>;
  /** Center colors when there are several centers, else null (ring colors). */
  colors: readonly number[] | null;
  proj: Projection;
  /** Draw area ZIPs as points (too many shapes, or shapes not loaded yet). */
  pointsOnly: boolean;
};

/**
 * ZIP shapes (or points) for hits and grey neighbors. Memoized: panning and zooming
 * only change the viewBox, so these thousands of paths are not re-rendered.
 */
export const ZipShapes = memo(function ZipShapes(p: ShapeProps) {
  const path = (z: ZipRecord) => {
    const poly = p.pointsOnly ? undefined : p.shapes?.get(z.zip);
    return poly ? polygonsToPath(poly, p.proj) : null;
  };
  return (
    <g>
      {p.nearby.map((z) => {
        const d = path(z);
        return d ? <path key={z.zip} d={d} className="zp" /> : null;
      })}
      {p.hits.map((h) => {
        if (h.zip.type !== "area") return null;
        const d = path(h.zip);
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
  hits: readonly ZipHit[];
  excluded: ReadonlySet<string>;
  colors: readonly number[] | null;
  proj: Projection;
  scale: number;
  /** Area ZIPs without a drawn shape also get a dot. */
  areaDots: ReadonlySet<string>;
};

/** Half the side of a PO Box square, in screen pixels. */
const PO_HALF_SIZE = 4.5;

/** PO Box / unique ZIPs as squares, plus area ZIPs that have no shape drawn (dots). */
export function ZipPoints({
  hits,
  excluded,
  colors,
  proj,
  scale,
  areaDots,
}: PointProps) {
  return (
    <g>
      {hits.map((h) => {
        const isPo = h.zip.type === "po";
        if (!isPo && !areaDots.has(h.zip.zip)) return null;
        const [x, y] = proj.project([h.zip.lng, h.zip.lat]);
        const off = excluded.has(h.zip.zip) ? " off" : "";
        if (isPo) {
          // Square, not a dot: PO Box ZIPs must be clear without relying on color.
          const half = PO_HALF_SIZE * scale;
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
}

/** ZIP code labels on area hits, only when zoomed in. */
export function ZipLabels({
  hits,
  proj,
  scale,
}: {
  hits: readonly ZipHit[];
  proj: Projection;
  scale: number;
}) {
  if (scale >= LABEL_MAX_SCALE) return null;
  return (
    <g className="lbls">
      {hits.map((h) => {
        if (h.zip.type !== "area") return null;
        const [x, y] = proj.project([h.zip.lng, h.zip.lat]);
        return (
          <text
            key={h.zip.zip}
            x={x}
            y={y + 4 * scale}
            fontSize={11 * scale}
            strokeWidth={3 * scale}
            className="lbl"
          >
            {h.zip.zip}
          </text>
        );
      })}
    </g>
  );
}

type RingProps = {
  points: readonly LatLng[];
  ringsMiles: readonly number[];
  ringLabels: readonly string[];
  colors: readonly number[] | null;
  proj: Projection;
  scale: number;
};

/** Ring circles with their distance label, and a pin at every center. */
export function RingsAndPins({
  points,
  ringsMiles,
  ringLabels,
  colors,
  proj,
  scale,
}: RingProps) {
  return (
    <g pointerEvents="none">
      {points.map((c, ci) => {
        const [x, y] = proj.project([c.lng, c.lat]);
        const multi = colors !== null;
        const k = `k${colors?.[ci] ?? ci}`;
        return (
          <g key={`${c.lat},${c.lng},${ci}`}>
            {ringsMiles.map((mi, ri) => {
              const r = proj.miles(mi);
              const cls = multi ? k : `r${ri}`;
              const dashed =
                multi && ri < ringsMiles.length - 1 ? " dashed" : "";
              return (
                <g key={ri} className={cls}>
                  <circle cx={x} cy={y} r={r} className={`ring${dashed}`} />
                  <text
                    x={x}
                    y={y - r - 4 * scale}
                    fontSize={12 * scale}
                    strokeWidth={3 * scale}
                    className="lbl ring-lbl"
                  >
                    {ringLabels[ri]}
                  </text>
                </g>
              );
            })}
            <g
              transform={`translate(${x} ${y}) scale(${scale})`}
              className={multi ? `pin ${k}` : "pin"}
            >
              <path
                d="M0 0 L-9 -14 A11 11 0 1 1 9 -14 Z"
                className="pin-body"
              />
              <circle cx={0} cy={-20} r={6.5} className="pin-ring" />
              <circle cx={0} cy={-20} r={3.5} className="pin-dot" />
            </g>
          </g>
        );
      })}
    </g>
  );
}
