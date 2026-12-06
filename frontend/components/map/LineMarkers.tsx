"use client";

import { memo, useMemo } from "react";
import { markerWidth, spacedMarkers } from "@/lib/map/line-markers";
import type { SceneLine } from "@/lib/map/map-scene";
import { LINE_MARKER_H, LINE_MARKER_PX } from "@/lib/map/map-style";
import type { Projection } from "@/lib/map/map-view";

type Props = {
  lines: readonly SceneLine[];
  proj: Projection;
  /** Map units per screen px. */
  scale: number;
};

/** One numbered marker (a pill with the table line number), centered on (x, y). */
function Marker({
  n,
  x,
  y,
  scale,
  hl = false,
}: {
  n: number;
  x: number;
  y: number;
  scale: number;
  hl?: boolean;
}) {
  const w = markerWidth(n);
  return (
    <g
      transform={`translate(${x} ${y}) scale(${scale})`}
      className={hl ? "lmark hl" : "lmark"}
      data-line={n}
    >
      <rect
        x={-w / 2}
        y={-LINE_MARKER_H / 2}
        width={w}
        height={LINE_MARKER_H}
        rx={LINE_MARKER_H / 2}
        data-line={n}
      />
      <text y={0.5} fontSize={LINE_MARKER_PX} data-line={n}>
        {n}
      </text>
    </g>
  );
}

/**
 * Line numbers at the "To" end of each bulk line. Numbers that would overlap
 * are left out (lower numbers win), so 1,000 lines stay readable; zooming in
 * shows more. Hovering one reports its line (data-line).
 */
export const LineMarkers = memo(function LineMarkers({
  lines,
  proj,
  scale,
}: Props) {
  const all = useMemo(
    () =>
      lines.flatMap((l) => {
        if (l.n === undefined) return [];
        const [x, y] = proj.project([l.to.lng, l.to.lat]);
        return [{ n: l.n, x, y }];
      }),
    [lines, proj],
  );
  const shown = useMemo(() => spacedMarkers(all, scale), [all, scale]);
  if (!all.length) return null;
  return (
    <g className="lmarks" data-markers={shown.length}>
      {shown.map((m) => (
        <Marker key={m.n} {...m} scale={scale} />
      ))}
    </g>
  );
});

/** The hovered line (table row or map marker): thicker line and its marker on top. */
export function LineHighlight({
  line,
  proj,
  scale,
}: Omit<Props, "lines"> & { line: SceneLine | null }) {
  if (!line || line.n === undefined) return null;
  const [x1, y1] = proj.project([line.from.lng, line.from.lat]);
  const [x2, y2] = proj.project([line.to.lng, line.to.lat]);
  return (
    <g pointerEvents="none" className="lhl" data-hl-line={line.n}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} className="dline-hl" />
      <Marker n={line.n} x={x2} y={y2} scale={scale} hl />
    </g>
  );
}

/** Line number under the mouse (a marker), or null. */
export function lineOf(target: EventTarget | null): number | null {
  const v = target instanceof Element ? target.getAttribute("data-line") : null;
  return v ? Number(v) : null;
}
