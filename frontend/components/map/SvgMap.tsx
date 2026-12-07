"use client";

import {
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  type Ref,
} from "react";
import {
  cameraOfView,
  fitView,
  makeProjection,
  polygonsToPath,
  viewOfCamera,
  type Bounds,
  type Projection,
  type ViewBox,
} from "@/lib/map/map-view";
import { focusBox, NO_ZIP_SET, type MapScene } from "@/lib/map/map-scene";
import { PO_HALF_PX } from "@/lib/map/map-style";
import { zipsUnderPins } from "@/lib/map/pin-clear";
import type { LngLatBox } from "@/lib/search/geo";
import { FOCUS_MARGIN_MI, MAP_FIT_PADDING } from "@/lib/site";
import type { MapEvents, MapHandle } from "./mapHandle";
import {
  Lines,
  Outlines,
  Pins,
  Rings,
  SelectedZip,
  ZipLabels,
  ZipPoints,
  ZipShapes,
} from "./MapLayers";
import { LineHighlight, LineMarkers, lineOf } from "./LineMarkers";
import { PictureLabels } from "./PictureLabels";
import { useMapView, zipOf, type Pt } from "./useMapView";
import { useSvgDetail } from "./useSvgDetail";

/** The SVG map's handle: the shared MapHandle plus the SVG for the PNG export. */
export type SvgMapHandle = MapHandle & {
  getSvg: () => SVGSVGElement | null;
  /** The "fit" view (all results) for a picture of this shape, or null. */
  homeBox: (aspect: number) => ViewBox | null;
};

export type MapLayerProps = MapEvents & {
  scene: MapScene;
  /** ZIPs drawn grey (removed, or outside the searched group). */
  off: ReadonlySet<string>;
  /** ZIP with the dark outline (table hover or "show on map"), or null. */
  hl: string | null;
  /** ZIP with the yellow outline (picked), or null. */
  selected: string | null;
  /** Line (table line number) drawn thicker, from table or marker hover; null = none. */
  hlLine: number | null;
  /** Making a PNG of a bulk result: every marker alone, every ZIP labelled. */
  picture?: boolean;
  /** "Pick a point" mode: every click reports a point. */
  picking: boolean;
  /** Screen reader name of the map. */
  label: string;
};

/** Projected bounds of a lng/lat box, grown around its middle by `pad`. */
function projectBox(box: LngLatBox, proj: Projection, pad = 1): Bounds {
  const [x0, y0] = proj.project([box[0], box[3]]);
  const [x1, y1] = proj.project([box[2], box[1]]);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const hw = ((x1 - x0) / 2) * pad;
  const hh = ((y1 - y0) / 2) * pad;
  return { minX: cx - hw, minY: cy - hh, maxX: cx + hw, maxY: cy + hh };
}

/** Interactive SVG map of a scene (default map; drawing only, ZipMap owns the controls). */
export function SvgMap({
  ref,
  ...p
}: MapLayerProps & { ref?: Ref<SvgMapHandle> }) {
  const { scene } = p;
  const svgRef = useRef<SVGSVGElement>(null);
  const { lat, lng } = scene.origin;
  const proj = useMemo(() => makeProjection({ lat, lng }), [lat, lng]);

  const onTap = (zip: string | null, at: Pt) => {
    if (p.picking || !zip) p.onTapPoint(proj.unproject(at.x, at.y));
    else p.onTapZip(zip);
  };
  const map = useMapView(svgRef, onTap);
  const { fit, jump, view } = map;
  // Zoomed in far enough: detailed shapes (ZIP3 files in view) for drawing.
  const detail = useSvgDetail(view, map.scale, proj, scene.shapes);
  const drawShapes = detail.drawShapes;

  // A new projection origin (other state) keeps the place and zoom on screen.
  const projRef = useRef(proj);
  useLayoutEffect(() => {
    const prev = projRef.current;
    projRef.current = proj;
    const el = svgRef.current;
    if (prev === proj || !el?.clientWidth) return;
    const cam = cameraOfView(view, el.clientWidth, prev);
    jump(viewOfCamera(cam, { w: el.clientWidth, h: el.clientHeight }, proj));
    // Only when the projection changes; `view` is read as it was before.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [proj, jump]);

  // One SVG path per drawn ZIP, built once per projection and scene
  // (panning only changes the viewBox, greying only changes classes).
  const pathOf = useMemo(() => {
    const paths = new Map<string, string>();
    if (!scene.pointsOnly) {
      const zips = [
        ...scene.area.map((s) => s.zip.zip),
        ...scene.context.map((z) => z.zip),
      ];
      for (const zip of zips) {
        const polys = drawShapes?.get(zip);
        if (polys) paths.set(zip, polygonsToPath(polys, proj));
      }
    }
    return (zip: string) => paths.get(zip) ?? null;
  }, [scene.area, scene.context, scene.pointsOnly, drawShapes, proj]);
  const dots = useMemo(
    () => scene.area.filter((s) => !pathOf(s.zip.zip)),
    [scene.area, pathOf],
  );
  const outlinePaths = useMemo(
    () => scene.outlines.map((polys) => polygonsToPath(polys, proj)),
    [scene.outlines, proj],
  );
  const homePad = scene.homePadding;
  const home = useMemo(
    () =>
      projectBox(scene.home, proj, homePad === undefined ? MAP_FIT_PADDING : 1),
    [scene.home, proj, homePad],
  );

  // Fit when the scene asks for it (a new search), not when ZIPs turn grey.
  const homeRef = useRef(home);
  const homePadRef = useRef(homePad);
  useEffect(() => {
    homeRef.current = home;
    homePadRef.current = homePad;
  });
  useEffect(() => {
    if (scene.homeKey) fit(homeRef.current, false, homePadRef.current);
  }, [scene.homeKey, fit]);

  // Report the exact view after every change (ZIPs in view); the owner waits
  // until the map stops, so animation frames cost only a timer reset.
  const onViewRef = useRef(p.onView);
  useEffect(() => {
    onViewRef.current = p.onView;
  });
  const { zoom: viewZoom, bbox: viewBbox } = detail;
  const viewKey = `${viewZoom}|${viewBbox.join(",")}`;
  useEffect(() => {
    const [zoom, bbox] = [viewZoom, viewBbox];
    if (Number.isFinite(zoom)) onViewRef.current({ zoom, bbox });
    // Keyed on the values (a new bbox array each render).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewKey]);

  useImperativeHandle(
    ref,
    () => ({
      zoomBy: (factor) => map.zoomBy(factor),
      fitHome(smooth = true) {
        if (scene.homeKey) fit(home, smooth, homePad);
      },
      showZip(zip, withZips = []) {
        const box = focusBox(scene, zip, withZips, drawShapes, FOCUS_MARGIN_MI);
        if (box) fit(projectBox(box, proj));
      },
      getCamera() {
        const w = svgRef.current?.clientWidth;
        return w ? cameraOfView(map.view, w, proj) : null;
      },
      setCamera(cam) {
        const el = svgRef.current;
        if (!el?.clientWidth) return;
        const px = { w: el.clientWidth, h: el.clientHeight };
        map.jump(viewOfCamera(cam, px, proj));
      },
      getSvg: () => svgRef.current,
      homeBox: (aspect) =>
        scene.homeKey ? fitView(home, aspect, homePad) : null,
    }),
    [map, fit, home, homePad, scene, proj, drawShapes],
  );

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (map.handlers.onPointerMove(e)) return leave();
    if (e.pointerType !== "mouse") return;
    // A marker sits on its ZIP's dot: the line wins.
    const line = lineOf(e.target);
    p.onHoverLine(line, e.clientX, e.clientY);
    p.onHover(line === null ? zipOf(e.target) : null, e.clientX, e.clientY);
  };
  const leave = () => {
    p.onHoverLine(null, 0, 0);
    p.onHover(null, 0, 0);
  };
  const hlLine = useMemo(
    () => scene.lines.find((l) => l.n === p.hlLine) ?? null,
    [scene.lines, p.hlLine],
  );
  const hlPath = p.hl ? pathOf(p.hl) : null;
  const sel = p.selected;
  const selPath = sel ? pathOf(sel) : null;
  const selPoint = useMemo(() => {
    if (!sel || selPath) return null;
    const z = [...scene.po, ...scene.area].find((s) => s.zip.zip === sel);
    return z ? proj.project([z.zip.lng, z.zip.lat]) : null;
  }, [sel, selPath, scene.po, scene.area, proj]);

  // PO squares under a pin or its label are hidden. Points are projected once
  // per scene (map units); each zoom step only divides by the scale (→ px).
  const poAt = useMemo(
    () =>
      scene.pins.length
        ? scene.po.map((s) => {
            const [x, y] = proj.project([s.zip.lng, s.zip.lat]);
            return { zip: s.zip.zip, x, y };
          })
        : null,
    [scene.po, scene.pins, proj],
  );
  const underPins = useMemo(() => {
    if (!poAt) return NO_ZIP_SET;
    const k = map.scale;
    const pins = scene.pins.map((pin) => {
      const [x, y] = proj.project([pin.point.lng, pin.point.lat]);
      return { x: x / k, y: y / k, label: pin.label ?? "" };
    });
    const pts = poAt.map((q) => ({ zip: q.zip, x: q.x / k, y: q.y / k }));
    return zipsUnderPins(pts, pins, PO_HALF_PX);
  }, [poAt, scene.pins, proj, map.scale]);

  return (
    <svg
      ref={svgRef}
      className={`zmap${p.picking ? " pick" : ""}`}
      data-detail={detail.files}
      data-zoom={detail.zoom.toFixed(2)}
      data-bbox={detail.bbox.map((n) => n.toFixed(5)).join(",")}
      viewBox={view.map((n) => n.toFixed(1)).join(" ")}
      role="img"
      aria-label={p.label}
      {...map.handlers}
      onPointerMove={onMove}
      onPointerLeave={leave}
    >
      <Outlines paths={outlinePaths} />
      <ZipShapes
        area={scene.area}
        context={scene.context}
        pathOf={pathOf}
        off={p.off}
      />
      {hlPath ? <path d={hlPath} className="zp-hl" /> : null}
      <Lines lines={scene.lines} proj={proj} scale={map.scale} />
      <Rings rings={scene.rings} proj={proj} scale={map.scale} />
      <ZipPoints
        po={scene.po}
        dots={dots}
        off={p.off}
        underPins={underPins}
        proj={proj}
        scale={map.scale}
      />
      <SelectedZip path={selPath} point={selPoint} scale={map.scale} />
      {scene.labels ? (
        <ZipLabels
          area={scene.area}
          rings={scene.rings}
          proj={proj}
          scale={map.scale}
          zoom={detail.zoom}
        />
      ) : null}
      {p.picture ? (
        <PictureLabels scene={scene} proj={proj} scale={map.scale} />
      ) : null}
      <LineMarkers
        lines={scene.lines}
        proj={proj}
        scale={map.scale}
        all={!!p.picture}
      />
      <LineHighlight line={hlLine} proj={proj} scale={map.scale} />
      {/* Pins + labels last: on top of every ZIP, square and label. */}
      <Pins pins={scene.pins} proj={proj} scale={map.scale} />
    </svg>
  );
}
