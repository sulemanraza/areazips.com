"use client";

import { memo, useMemo } from "react";
import {
  groupMarkers,
  groupingScale,
  markerLabel,
  markerWidth,
  type MarkerGroup,
} from "@/lib/map/line-markers";
import type { SceneLine } from "@/lib/map/map-scene";
import { LINE_MARKER_H, LINE_MARKER_PX } from "@/lib/map/map-style";
import type { Projection } from "@/lib/map/map-view";

type Props = {
  lines: readonly SceneLine[];
  proj: Projection;
  /** Map units per screen px. */
  scale: number;
};

/** One marker pill centered on (x, y): "3 · 77005", or a group "1–4". */
function Marker({
  g,
  scale,
  hl = false,
}: {
  g: MarkerGroup;
  scale: number;
  hl?: boolean;
}) {
  const w = markerWidth(g.label);
  const single = g.ns.length === 1;
  // data-line on every part: the hover handler reads it from the target.
  const id = single ? { "data-line": g.ns[0] } : { "data-group": g.label };
  const cls = `lmark${single ? "" : " grp"}${hl ? " hl" : ""}`;
  return (
    <g
      transform={`translate(${g.x} ${g.y}) scale(${scale})`}
      className={cls}
      {...id}
    >
      <rect
        x={-w / 2}
        y={-LINE_MARKER_H / 2}
        width={w}
        height={LINE_MARKER_H}
        rx={LINE_MARKER_H / 2}
        {...id}
      />
      <text y={0.5} fontSize={LINE_MARKER_PX} {...id}>
        {g.label}
      </text>
    </g>
  );
}

/**
 * Markers at the "To" end of each bulk line: "1 · 77005". Markers that would
 * overlap join one group marker ("1–4") that splits when zoomed in. `all`
 * (PNG of a bulk result): every line its own marker.
 */
export const LineMarkers = memo(function LineMarkers({
  lines,
  proj,
  scale,
  all = false,
}: Props & { all?: boolean }) {
  const markers = useMemo(
    () =>
      lines.flatMap((l) => {
        if (l.n === undefined) return [];
        const [x, y] = proj.project([l.to.lng, l.to.lat]);
        return [{ n: l.n, zip: l.zip ?? "", x, y }];
      }),
    [lines, proj],
  );
  const gScale = groupingScale(scale);
  const groups = useMemo(
    () => groupMarkers(markers, gScale, all),
    [markers, gScale, all],
  );
  if (!markers.length) return null;
  return (
    <g
      className="lmarks"
      data-markers={groups.length}
      data-singles={groups.filter((g) => g.ns.length === 1).length}
    >
      {groups.map((g) => (
        <Marker key={g.ns[0]} g={g} scale={scale} />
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
  const g = {
    ns: [line.n],
    x: x2,
    y: y2,
    label: markerLabel(line.n, line.zip ?? ""),
  };
  return (
    <g pointerEvents="none" className="lhl" data-hl-line={line.n}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} className="dline-hl" />
      <Marker g={g} scale={scale} hl />
    </g>
  );
}

/** Line number under the mouse (a single marker), or null. */
export function lineOf(target: EventTarget | null): number | null {
  const v = target instanceof Element ? target.getAttribute("data-line") : null;
  return v ? Number(v) : null;
}
