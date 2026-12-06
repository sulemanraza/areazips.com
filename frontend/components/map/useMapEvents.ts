"use client";

import { useMemo, useRef, type ReactNode, type RefObject } from "react";
import { roundPoint, type LatLng } from "@/lib/search/geo";
import type { MapView } from "@/lib/map/map-view";
import type { SceneZip } from "@/lib/map/map-scene";
import type { MapEvents } from "./mapHandle";
import type { MapTooltipHandle } from "./MapTooltip";

type Input = {
  byZip: ReadonlyMap<string, SceneZip>;
  tipRef: RefObject<MapTooltipHandle | null>;
  tooltip: (zip: SceneZip) => ReactNode;
  lineTooltip?: (n: number) => ReactNode;
  onHoverZip: (zip: string | null) => void;
  onHoverLine: (n: number | null) => void;
  onTapZip: (zip: string) => void;
  onTapPoint: (point: LatLng) => void;
  onView: (view: MapView) => void;
  /** "Move center" mode: the next click places a point. */
  pick: {
    on: boolean;
    onPick: (point: LatLng) => void;
    onMode: (on: boolean) => void;
  };
};

/**
 * The events both maps report (MapEvents), turned into the tool's callbacks:
 * hover card, line card (wins over the ZIP card below it), taps, pick mode.
 */
export function useMapEvents(i: Input): MapEvents {
  // Line marker under the mouse: its card wins over the ZIP card below it.
  const lineOn = useRef<number | null>(null);
  const { byZip, tipRef, tooltip, lineTooltip, pick } = i;
  const { onHoverZip, onHoverLine, onTapZip, onTapPoint, onView } = i;
  return useMemo<MapEvents>(
    () => ({
      onHover(zip, x, y) {
        const hit = zip ? byZip.get(zip) : undefined;
        if (lineOn.current === null) {
          if (hit) tipRef.current?.show(tooltip(hit), x, y);
          else tipRef.current?.hide();
        }
        onHoverZip(hit ? hit.zip.zip : null);
      },
      onHoverLine(n, x, y) {
        const was = lineOn.current;
        lineOn.current = n;
        if (n !== null && lineTooltip)
          tipRef.current?.show(lineTooltip(n), x, y);
        else if (was !== null) tipRef.current?.hide();
        if (n !== was) onHoverLine(n);
      },
      onTapZip(zip) {
        if (byZip.has(zip)) onTapZip(zip);
      },
      onTapPoint(point) {
        if (!pick.on) return onTapPoint(point);
        pick.onPick(roundPoint(point));
        pick.onMode(false);
      },
      onView,
    }),
    [
      byZip,
      tipRef,
      onHoverZip,
      onHoverLine,
      onTapZip,
      tooltip,
      lineTooltip,
      onTapPoint,
      onView,
      pick,
    ],
  );
}
