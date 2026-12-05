"use client";

import {
  lazy,
  Suspense,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type Ref,
} from "react";
import { homeBox, zipBox, type MapView } from "@/lib/map-view";
import { streetMapData } from "@/lib/street-map-data";
import type { MapEvents, MapHandle } from "./mapHandle";
import type { StreetHandle } from "./StreetMap";
import { useDetailShapes } from "./useDetailShapes";
import type { ZipSearch } from "./useZipSearch";

// MapLibre is only downloaded the first time this component renders.
const StreetMap = lazy(() => import("./StreetMap"));

/** Extra miles around a single ZIP when the table asks the map to show it (same as the SVG map). */
const FOCUS_MARGIN_MI = 1.5;

type Props = MapEvents & {
  ref?: Ref<MapHandle>;
  search: ZipSearch;
  excluded: ReadonlySet<string>;
  hl: string | null;
  picking: boolean;
};

/**
 * The street map over the SVG map: data from the search, detailed shapes when
 * zoomed in, MapLibre loaded on demand. Implements the same MapHandle as the SVG map.
 */
export function StreetMapLayer({ ref, search, excluded, ...p }: Props) {
  const { area, po, shapes, colors, points, rings, hits } = search;
  const [view, setView] = useState<MapView | null>(null);
  const detail = useDetailShapes(view);
  const street = useRef<StreetHandle>(null);
  // Zoomed in: detailed shapes where loaded, light shapes for the rest.
  const shapesInUse = useMemo(
    () =>
      detail.shapes?.size
        ? new Map([...(shapes ?? []), ...detail.shapes])
        : shapes,
    [shapes, detail.shapes],
  );
  const data = useMemo(
    () =>
      streetMapData({
        area,
        po,
        shapes: shapesInUse,
        excluded,
        colors,
        points,
        rings,
      }),
    [area, po, shapesInUse, excluded, colors, points, rings],
  );
  const home = useMemo(
    () => homeBox(points, rings[rings.length - 1]?.miles ?? 1),
    [points, rings],
  );

  useImperativeHandle(
    ref,
    () => ({
      zoomBy: (factor) => street.current?.zoomBy(factor),
      fitHome: (smooth = true) => street.current?.fit(home, smooth),
      showZip(zip) {
        const hit = hits.find((h) => h.zip.zip === zip);
        if (!hit) return;
        const box = zipBox(hit.zip, shapesInUse?.get(zip), FOCUS_MARGIN_MI);
        street.current?.fit(box, true);
      },
    }),
    [home, hits, shapesInUse],
  );

  return (
    <Suspense
      fallback={
        <div className="street-map" data-status="loading">
          <p className="street-loading">Loading street map…</p>
        </div>
      }
    >
      <StreetMap
        ref={street}
        data={data}
        home={home}
        onView={setView}
        view={view}
        detailFiles={detail.files}
        {...p}
      />
    </Suspense>
  );
}
