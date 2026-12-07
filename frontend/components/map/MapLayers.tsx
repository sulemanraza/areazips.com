"use client";

import { memo, useMemo } from "react";
import type { ZipRecord } from "@/lib/search/inclusion";
import {
  pickLabels,
  ringLabelObstacles,
  type LabelCandidate,
} from "@/lib/map/map-labels";
import type {
  SceneLine,
  SceneRing,
  ScenePin,
  SceneZip,
} from "@/lib/map/map-scene";
import type { Projection } from "@/lib/map/map-view";
import {
  LABEL_MIN_ZOOM,
  PIN_PATH,
  PO_HALF_PX,
  RING_LABEL_GAP_PX,
  RING_LABEL_PX,
  ZIP_LABEL_PX,
} from "@/lib/map/map-style";

/** SVG path "d" of a ZIP shape, or null if none is drawn (cached per shapes + projection in SvgMap). */
export type PathOf = (zip: string) => string | null;

type ShapeProps = {
  area: readonly SceneZip[];
  context: readonly ZipRecord[];
  pathOf: PathOf;
  /** ZIPs drawn grey (removed, or outside the searched group). */
  off: ReadonlySet<string>;
};

/**
 * ZIP shapes in their paint color, plus grey context shapes. Memoized, and path
 * strings come from a cache: panning only changes the viewBox, and greying a
 * ZIP only changes classes.
 */
export const ZipShapes = memo(function ZipShapes(p: ShapeProps) {
  return (
    <g>
      {p.context.map((z) => {
        const d = p.pathOf(z.zip);
        return d ? <path key={z.zip} d={d} className="zp" /> : null;
      })}
      {p.area.map(({ zip: z, paint }) => {
        const d = p.pathOf(z.zip);
        if (!d) return null;
        const off = p.off.has(z.zip) ? " off" : "";
        return (
          <path
            key={z.zip}
            d={d}
            data-z={z.zip}
            className={`zp on ${paint}${off}`}
          />
        );
      })}
    </g>
  );
});

type PointProps = {
  /** PO Box / unique ZIPs (squares). */
  po: readonly SceneZip[];
  /** Area ZIPs without a drawn shape (dots). */
  dots: readonly SceneZip[];
  off: ReadonlySet<string>;
  /** PO squares under a center pin or its label: hidden, so the pin stays readable. */
  underPins: ReadonlySet<string>;
  proj: Projection;
  scale: number;
};

/** PO Box / unique ZIPs as squares, plus area ZIPs that have no shape drawn (dots). */
export const ZipPoints = memo(function ZipPoints({
  po,
  dots,
  off,
  underPins,
  proj,
  scale,
}: PointProps) {
  return (
    <g>
      {[...dots, ...po].map(({ zip: z, paint }) => {
        const [x, y] = proj.project([z.lng, z.lat]);
        const grey = off.has(z.zip) ? " off" : "";
        if (z.type === "po") {
          // Square, not a dot: PO Box ZIPs must be clear without relying on color.
          const half = PO_HALF_PX * scale;
          return (
            <rect
              key={z.zip}
              x={x - half}
              y={y - half}
              width={2 * half}
              height={2 * half}
              strokeWidth={1.5 * scale}
              data-z={z.zip}
              className={`on po${grey}${underPins.has(z.zip) ? " under" : ""}`}
            />
          );
        }
        return (
          <circle
            key={z.zip}
            cx={x}
            cy={y}
            r={4 * scale}
            strokeWidth={1.5 * scale}
            data-z={z.zip}
            className={`on pt ${paint}${grey}`}
          />
        );
      })}
    </g>
  );
});

/**
 * ZIP code labels on area ZIPs, only when zoomed in. Labels that would overlap
 * are hidden (bigger, then higher-ranked ZIPs win); zooming in brings them back.
 */
export const ZipLabels = memo(function ZipLabels({
  area,
  rings,
  proj,
  scale,
  zoom,
}: {
  area: readonly SceneZip[];
  /** ZIP labels never sit under a ring label ("10 mi"). */
  rings: readonly SceneRing[];
  proj: Projection;
  scale: number;
  /** Web-map zoom of the view (same scale as the street map). */
  zoom: number;
}) {
  const candidates = useMemo<LabelCandidate[]>(
    () =>
      area.map(({ zip: z, rank }) => {
        const [x, y] = proj.project([z.lng, z.lat]);
        return { zip: z.zip, x, y, landSqMi: z.landSqMi, miles: rank };
      }),
    [area, proj],
  );
  const show = zoom >= LABEL_MIN_ZOOM;
  const labels = useMemo(() => {
    if (!show) return [];
    const blocked = rings.flatMap((r) =>
      ringLabelObstacles(
        [proj.project([r.center.lng, r.center.lat])],
        [{ r: proj.miles(r.miles), label: r.label }],
        scale,
      ),
    );
    return pickLabels(candidates, scale, blocked);
  }, [show, candidates, scale, rings, proj]);
  if (!show) return null;
  return (
    <g className="lbls">
      {labels.map(({ zip, x, y }) => (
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
      ))}
    </g>
  );
});

type LayerProps = { proj: Projection; scale: number };

/** Ring circles with their distance label. */
export const Rings = memo(function Rings({
  rings,
  proj,
  scale,
}: LayerProps & { rings: readonly SceneRing[] }) {
  return (
    <g pointerEvents="none">
      {rings.map((ring, i) => {
        const [x, y] = proj.project([ring.center.lng, ring.center.lat]);
        const r = proj.miles(ring.miles);
        return (
          <g key={i} className={ring.paint}>
            <circle
              cx={x}
              cy={y}
              r={r}
              className={`ring${ring.dashed ? " dashed" : ""}`}
            />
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
    </g>
  );
});

/** A pin at every center (drawn last: on top of ZIPs, squares and labels). */
export const Pins = memo(function Pins({
  pins,
  proj,
  scale,
}: LayerProps & { pins: readonly ScenePin[] }) {
  return (
    <g pointerEvents="none">
      {pins.map((pin, i) => {
        const [x, y] = proj.project([pin.point.lng, pin.point.lat]);
        return (
          <g
            key={`${pin.point.lat},${pin.point.lng},${i}`}
            transform={`translate(${x} ${y}) scale(${scale})`}
            className={pin.paint ? `pin ${pin.paint}` : "pin"}
          >
            <path d={PIN_PATH} className="pin-body" />
            <circle cx={0} cy={-20} r={6.5} className="pin-ring" />
            <circle cx={0} cy={-20} r={3.5} className="pin-dot" />
            {pin.label ? (
              <text
                y={-38}
                fontSize={RING_LABEL_PX}
                strokeWidth={3}
                className="lbl pin-lbl"
              >
                {pin.label}
              </text>
            ) : null}
          </g>
        );
      })}
    </g>
  );
});

/** Straight distance lines with their label ("1,234.5 mi") in the middle. */
export const Lines = memo(function Lines({
  lines,
  proj,
  scale,
}: {
  lines: readonly SceneLine[];
  proj: Projection;
  scale: number;
}) {
  return (
    <g pointerEvents="none">
      {lines.map((l, i) => {
        const [x1, y1] = proj.project([l.from.lng, l.from.lat]);
        const [x2, y2] = proj.project([l.to.lng, l.to.lat]);
        return (
          <g key={i}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} className="dline" />
            {l.label ? (
              <text
                x={(x1 + x2) / 2}
                y={(y1 + y2) / 2 - RING_LABEL_GAP_PX * 2 * scale}
                fontSize={RING_LABEL_PX * scale}
                strokeWidth={3 * scale}
                className="lbl dline-lbl"
              >
                {l.label}
              </text>
            ) : null}
          </g>
        );
      })}
    </g>
  );
});

/** Region borders (state outlines) under the ZIPs. */
export const Outlines = memo(function Outlines({
  paths,
}: {
  paths: readonly string[];
}) {
  return (
    <g pointerEvents="none">
      {paths.map((d, i) => (
        <path key={i} d={d} className="ol" />
      ))}
    </g>
  );
});

/**
 * The selected ZIP: yellow outline with a light halo (a shape), or a bigger
 * yellow-edged square (a PO Box point).
 */
export function SelectedZip({
  path,
  point,
  scale,
}: {
  path: string | null;
  /** Projected [x, y] of a ZIP without a drawn shape. */
  point: [number, number] | null;
  scale: number;
}) {
  if (path) {
    return (
      <g pointerEvents="none">
        <path d={path} className="zp-sel-halo" />
        <path d={path} className="zp-sel" />
      </g>
    );
  }
  if (!point) return null;
  const half = (PO_HALF_PX + 3) * scale;
  return (
    <rect
      x={point[0] - half}
      y={point[1] - half}
      width={2 * half}
      height={2 * half}
      strokeWidth={3 * scale}
      className="pt-sel"
      pointerEvents="none"
    />
  );
}
