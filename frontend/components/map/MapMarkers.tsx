"use client";

// Rings, center pins and distance lines of the SVG map (split from MapLayers.tsx).
import { memo } from "react";
import type { SceneLine, SceneRing, ScenePin } from "@/lib/map/map-scene";
import type { Projection } from "@/lib/map/map-view";
import {
  PIN_PATH,
  RING_LABEL_GAP_PX,
  RING_LABEL_PX,
} from "@/lib/map/map-style";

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
