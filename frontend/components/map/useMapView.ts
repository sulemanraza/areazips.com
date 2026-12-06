"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  fitView,
  lerpView,
  panView,
  resizeView,
  unitsPerPx,
  zoomView,
  type Bounds,
  type ViewBox,
} from "@/lib/map/map-view";
import { prefersReducedMotion } from "@/lib/ui/browser-prefs";

/** Pixels a pointer may move before a tap becomes a drag. */
const DRAG_THRESHOLD_PX = 4;
const ZOOM_ANIMATION_MS = 250;
const WHEEL_ZOOM = 1.2;

export type Pt = { x: number; y: number };
type Gesture = {
  pointers: Map<number, Pt>;
  start: Pt;
  startView: ViewBox;
  moved: boolean;
  /** ZIP under the finger / mouse when the gesture started. */
  zip: string | null;
  pinch: { dist: number; mid: Pt; view: ViewBox } | null;
};

/** The ZIP code of the map shape under a pointer (data-z attribute), if any. */
export function zipOf(target: EventTarget | null): string | null {
  return target instanceof Element ? target.getAttribute("data-z") : null;
}

/**
 * viewBox state for the SVG map: fit, zoom buttons (smooth, 250 ms), mouse wheel,
 * drag, and two-finger pinch / one-finger pan on touch (pointer events).
 * `onTap` gets a click that was not a drag: the ZIP under it (if any) and the SVG point.
 */
export function useMapView(
  svgRef: RefObject<SVGSVGElement | null>,
  onTap: (zip: string | null, at: Pt) => void,
) {
  const [view, setView] = useState<ViewBox>([-500, -500, 1000, 1000]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const viewRef = useRef(view);
  const anim = useRef(0);
  const gesture = useRef<Gesture | null>(null);

  const apply = useCallback((v: ViewBox) => {
    viewRef.current = v;
    setView(v);
  }, []);

  // Where a running animation ends: quick zoom clicks add up from there.
  const goal = useRef<ViewBox | null>(null);
  const animateTo = useCallback(
    (target: ViewBox) => {
      cancelAnimationFrame(anim.current);
      goal.current = null;
      if (prefersReducedMotion()) return apply(target);
      goal.current = target;
      const from = viewRef.current;
      const t0 = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / ZOOM_ANIMATION_MS);
        apply(lerpView(from, target, 1 - (1 - t) ** 3));
        if (t < 1) anim.current = requestAnimationFrame(step);
        else goal.current = null;
      };
      anim.current = requestAnimationFrame(step);
    },
    [apply],
  );

  /** Screen point → SVG coordinates under the current view. */
  const toSvg = useCallback(
    (clientX: number, clientY: number, v = viewRef.current): Pt => {
      const r = svgRef.current?.getBoundingClientRect();
      if (!r || !r.width) return { x: v[0] + v[2] / 2, y: v[1] + v[3] / 2 };
      return {
        x: v[0] + ((clientX - r.left) / r.width) * v[2],
        y: v[1] + ((clientY - r.top) / r.height) * v[3],
      };
    },
    [svgRef],
  );

  const aspect = useCallback(() => {
    const r = svgRef.current?.getBoundingClientRect();
    return r && r.height ? r.width / r.height : 1.5;
  }, [svgRef]);

  const fit = useCallback(
    (b: Bounds, smooth = true, pad?: number) => {
      const v = fitView(b, aspect(), pad);
      if (smooth) animateTo(v);
      else apply(v);
    },
    [animateTo, apply, aspect],
  );

  const zoomBy = useCallback(
    (factor: number) =>
      animateTo(zoomView(goal.current ?? viewRef.current, factor)),
    [animateTo],
  );

  // Track the map size (labels and pins keep a fixed screen size). When the box
  // changes (panels, full screen) keep the zoom and center and show more or less
  // area, like the street map; the owner refits once the size has settled.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    let last = { w: 0, h: 0 };
    const ro = new ResizeObserver(() => {
      const next = { w: svg.clientWidth, h: svg.clientHeight };
      if (next.w === last.w && next.h === last.h) return;
      if (last.w && last.h) apply(resizeView(viewRef.current, last, next));
      last = next;
      setSize(next);
    });
    ro.observe(svg);
    return () => ro.disconnect();
  }, [svgRef, apply]);

  // Wheel zoom needs a non-passive listener to stop the page from scrolling.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      cancelAnimationFrame(anim.current);
      goal.current = null;
      const p = toSvg(e.clientX, e.clientY);
      apply(
        zoomView(
          viewRef.current,
          e.deltaY > 0 ? WHEEL_ZOOM : 1 / WHEEL_ZOOM,
          p.x,
          p.y,
        ),
      );
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, [svgRef, apply, toSvg]);

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    cancelAnimationFrame(anim.current);
    goal.current = null;
    e.currentTarget.setPointerCapture(e.pointerId);
    const g = gesture.current;
    const pt = { x: e.clientX, y: e.clientY };
    if (!g) {
      gesture.current = {
        pointers: new Map([[e.pointerId, pt]]),
        start: pt,
        startView: viewRef.current,
        moved: false,
        zip: zipOf(e.target),
        pinch: null,
      };
      return;
    }
    g.pointers.set(e.pointerId, pt);
    if (g.pointers.size === 2) {
      const [a, b] = [...g.pointers.values()];
      g.moved = true;
      g.pinch = {
        dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        view: viewRef.current,
      };
    }
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const g = gesture.current;
    if (!g || !g.pointers.has(e.pointerId)) return false;
    g.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const w = svgRef.current?.clientWidth ?? 1;
    if (g.pinch && g.pointers.size >= 2) {
      const [a, b] = [...g.pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const anchor = toSvg(g.pinch.mid.x, g.pinch.mid.y, g.pinch.view);
      const zoomed = zoomView(
        g.pinch.view,
        g.pinch.dist / dist,
        anchor.x,
        anchor.y,
      );
      apply(panView(zoomed, mid.x - g.pinch.mid.x, mid.y - g.pinch.mid.y, w));
      return true;
    }
    const dx = e.clientX - g.start.x;
    const dy = e.clientY - g.start.y;
    if (!g.moved && Math.abs(dx) + Math.abs(dy) <= DRAG_THRESHOLD_PX)
      return true;
    g.moved = true;
    apply(panView(g.startView, dx, dy, w));
    return true;
  };

  const onPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const g = gesture.current;
    if (!g) return;
    g.pointers.delete(e.pointerId);
    if (g.pointers.size > 0) {
      // One finger lifted after a pinch: continue as a pan from here.
      const [rest] = [...g.pointers.values()];
      g.pinch = null;
      g.start = rest;
      g.startView = viewRef.current;
      return;
    }
    gesture.current = null;
    if (!g.moved && e.type === "pointerup")
      onTap(g.zip, toSvg(e.clientX, e.clientY));
  };

  const scale = size.w ? unitsPerPx(view, size.w, size.h) : 1;
  return {
    view,
    scale,
    fit,
    zoomBy,
    /** Show a view at once (no animation), e.g. the other map's camera. */
    jump: (v: ViewBox) => {
      cancelAnimationFrame(anim.current);
      goal.current = null;
      apply(v);
    },
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel: onPointerUp,
    },
  };
}
