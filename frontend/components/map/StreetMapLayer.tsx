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
import { homeBox, zipBox, type Camera, type MapView } from "@/lib/map/map-view";
import { FOCUS_MARGIN_MI } from "@/lib/site";
import { streetMapData } from "@/lib/map/street-map-data";
import type { MapEvents, MapHandle } from "./mapHandle";
import type { StreetHandle } from "./StreetMap";
import { useDetailShapes } from "./useDetailShapes";
import type { ZipSearch } from "@/components/radius/useZipSearch";

// MapLibre is only downloaded the first time this component renders.
const StreetMap = lazy(() => import("./StreetMap"));

type Props = MapEvents & {
  ref?: Ref<MapHandle>;
  search: ZipSearch;
  excluded: ReadonlySet<string>;
  hl: string | null;
  picking: boolean;
  /** Camera to open at (the SVG map's view when switching). */
  camera: Camera | null;
};

/**
 * The street map over the SVG map: data from the search, detailed shapes when
 * zoomed in, MapLibre loaded on demand. Implements the same MapHandle as the SVG map.
 */
export function StreetMapLayer({ ref, search, excluded, ...p }: Props) {
  const { area, po, shapes, colors, points, rings, hits } = search;
  const [view, setView] = useState<MapView | null>(null);
  // Zoomed in: detailed shapes where loaded, light shapes for the rest.
  // Same rule as the SVG map: no base shapes (too many states) → no detail either.
  const detail = useDetailShapes(shapes ? view : null, shapes);
  const shapesInUse = detail.shapes;
  const street = useRef<StreetHandle>(null);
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
      getCamera: () => street.current?.getCamera() ?? null,
      setCamera: (cam) => street.current?.setCamera(cam),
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
