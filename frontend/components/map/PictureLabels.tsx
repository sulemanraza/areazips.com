"use client";

import { useMemo } from "react";
import type { MapScene } from "@/lib/map/map-scene";
import { placeLabels } from "@/lib/map/picture-labels";
import { MONO_CHAR_EM, ZIP_LABEL_PX } from "@/lib/map/map-style";
import type { Projection } from "@/lib/map/map-view";

/** Gap between a ZIP point and its label (screen px). */
const GAP_PX = 6;
/** Width of a 5-digit ZIP label (plus air) and its line height, in font sizes. */
const ZIP_W = 5 * MONO_CHAR_EM + 0.3;
const LINE_H = 1.25;

/**
 * PNG of a bulk result: every result ZIP labelled next to its point; labels
 * that would overlap move down a line (picture-labels.ts). ZIPs that already carry a
 * line marker or a pin label are skipped.
 */
export function PictureLabels({
  scene,
  proj,
  scale,
}: {
  scene: MapScene;
  proj: Projection;
  scale: number;
}) {
  const px = ZIP_LABEL_PX * scale;
  // Only while a picture is made, but thousands of ZIPs: place them once.
  const { zips, spots } = useMemo(() => {
    const named = new Set([
      ...scene.lines.flatMap((l) =>
        l.n !== undefined && l.zip ? [l.zip] : [],
      ),
      ...scene.pins.flatMap((p) => (p.label ? [p.label] : [])),
    ]);
    const list = [...scene.area, ...scene.po].filter(
      (s) => !named.has(s.zip.zip),
    );
    const placed = placeLabels(
      list.map(({ zip: z }) => {
        const [x, y] = proj.project([z.lng, z.lat]);
        return { x, y };
      }),
      ZIP_W * ZIP_LABEL_PX * scale,
      LINE_H * ZIP_LABEL_PX * scale,
      GAP_PX * scale,
    );
    return { zips: list, spots: placed };
  }, [scene, proj, scale]);
  return (
    <g pointerEvents="none" className="pic-lbls" data-labels={zips.length}>
      {zips.map(({ zip: z }, i) => (
        <text
          key={z.zip}
          x={spots[i].x}
          y={spots[i].y}
          fontSize={px}
          strokeWidth={3 * scale}
          className="lbl pic-lbl"
        >
          {z.zip}
        </text>
      ))}
    </g>
  );
}
