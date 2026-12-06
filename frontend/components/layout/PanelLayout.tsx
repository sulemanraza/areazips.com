"use client";

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  type ReactNode,
  type Ref,
} from "react";
import { flushSync } from "react-dom";
import { Icon } from "@/components/ui/Icon";
import { TOOL_BOX_ATTR } from "@/lib/ui/scroll-ui";
import { useFitSteps } from "./useFitSteps";
import { usePanels, type PanelSide } from "./usePanels";

type Props = {
  /** Layout id: element ids and the localStorage key (az-panels-{id}). */
  id: string;
  /** Extra classes for the outer <section> (e.g. "card tool"). */
  className?: string;
  sectionRef?: Ref<HTMLElement>;
  /** Lets the owner open a panel from code (e.g. to focus a field in it). */
  panelsRef?: Ref<PanelLayoutHandle>;
  labelledBy: string;
  /** Content before the grid areas (e.g. a hidden heading). */
  heading?: ReactNode;
  left: ReactNode;
  /** Above the map, next to the left panel (e.g. totals). */
  top?: ReactNode;
  /** The map; gets a key that changes when the panels change, so it can refit. */
  center: (layoutKey: string) => ReactNode;
  right: ReactNode;
  /** Plain names for the button labels: "Hide controls", "Show results". */
  names: Record<PanelSide, string>;
  /** Short text on the closed panel strip, e.g. "135 ZIPs". */
  summary?: Partial<Record<PanelSide, string>>;
  /** Anything else inside the section (toast). */
  children?: ReactNode;
};

const SIDES: PanelSide[] = ["left", "right"];

export type PanelLayoutHandle = {
  /** Open a side panel (no-op when open, and on phones where both are open). */
  show: (side: PanelSide) => void;
};

/** Gives the section element to our own ref and the caller's (object or callback). */
function setRefs(
  el: HTMLElement | null,
  own: { current: HTMLElement | null },
  outer?: Ref<HTMLElement>,
) {
  own.current = el;
  if (typeof outer === "function") outer(el);
  else if (outer) outer.current = el;
}

/** Panel animation (250 ms, styles/tool-layout/panels.css) plus the map's refit. */
const HOLD_SCROLL_MS = 600;
let holdTimer = 0;

/**
 * Opening or closing a panel must never move the page. The browser's scroll
 * anchoring would shift it while the grid animates (the section changes
 * height), so it is off on the whole page until the layout has settled.
 * (Turning it off only for .split is not enough: the browser then anchors to
 * content below the tool and moves the page by the height change.)
 */
function holdScroll() {
  const root = document.documentElement;
  root.dataset.holdScroll = "";
  window.clearTimeout(holdTimer);
  holdTimer = window.setTimeout(
    () => delete root.dataset.holdScroll,
    HOLD_SCROLL_MS,
  );
}

/**
 * Three-area tool layout (left panel | map | right panel) whose side panels can
 * be closed on wide screens (≥1024 px) to give the map more room. "Hide" tabs
 * sit on the map's edge next to each panel (never over panel content); a
 * closed panel leaves a strip with a "show" button. Phones keep the stacked
 * layout. Reusable: radius tool (home) and the ZIP code map page.
 */
export function PanelLayout({ sectionRef, panelsRef, ...p }: Props) {
  const { open, toggle, show } = usePanels(p.id);
  const box = useRef<HTMLElement | null>(null);
  useFitSteps(box);
  // Stable callback: an inline one is detached / re-attached on every render.
  const setSection = useCallback(
    (el: HTMLElement | null) => setRefs(el, box, sectionRef),
    [sectionRef],
  );
  useImperativeHandle(
    panelsRef,
    () => ({
      show(side) {
        holdScroll();
        // Drawn at once, so the caller can focus a field in the panel next.
        flushSync(() => show(side));
      },
    }),
    [show],
  );
  const layoutKey = `${open.left ? 1 : 0}${open.right ? 1 : 0}`;
  const hideRefs = useRef<Record<PanelSide, HTMLButtonElement | null>>({
    left: null,
    right: null,
  });
  const showRefs = useRef<Record<PanelSide, HTMLButtonElement | null>>({
    left: null,
    right: null,
  });
  const moved = useRef<PanelSide | null>(null);

  // After a click the pressed button disappears: move focus to its partner.
  useEffect(() => {
    const side = moved.current;
    if (!side) return;
    moved.current = null;
    (open[side] ? hideRefs : showRefs).current[side]?.focus({
      preventScroll: true,
    });
  }, [open]);

  const click = (side: PanelSide) => {
    moved.current = side;
    holdScroll();
    toggle(side);
  };
  const bodyId = (side: PanelSide) => `${p.id}-${side}`;
  const panel = (side: PanelSide) => (
    <div className={`split-side split-${side}`}>
      <div id={bodyId(side)} className="split-body" hidden={!open[side]}>
        {side === "left" ? p.left : p.right}
      </div>
      {open[side] ? null : (
        <button
          ref={(el) => {
            showRefs.current[side] = el;
          }}
          type="button"
          className="split-show"
          aria-expanded="false"
          aria-controls={bodyId(side)}
          aria-label={`Show ${p.names[side]}${p.summary?.[side] ? ` (${p.summary[side]})` : ""}`}
          onClick={() => click(side)}
        >
          <Icon
            name={side === "left" ? "chevron-right" : "chevron-left"}
            size={16}
          />
          <span className="split-show-text">
            {p.summary?.[side] ?? `Show ${p.names[side]}`}
          </span>
        </button>
      )}
    </div>
  );

  return (
    <section
      ref={setSection}
      id={p.id}
      className={`split ${p.className ?? ""}`}
      {...{ [TOOL_BOX_ATTR]: "" }}
      data-left={open.left ? "open" : "closed"}
      data-right={open.right ? "open" : "closed"}
      aria-labelledby={p.labelledBy}
    >
      {p.heading}
      {panel("left")}
      {p.top ? <div className="split-top">{p.top}</div> : null}
      <div className="split-center">
        {p.center(layoutKey)}
        {SIDES.map((side) =>
          open[side] ? (
            <button
              key={side}
              ref={(el) => {
                hideRefs.current[side] = el;
              }}
              type="button"
              className={`split-hide split-hide-${side}`}
              aria-expanded="true"
              aria-controls={bodyId(side)}
              aria-label={`Hide ${p.names[side]}`}
              title={`Hide ${p.names[side]}`}
              onClick={() => click(side)}
            >
              <Icon
                name={side === "left" ? "chevron-left" : "chevron-right"}
                size={16}
              />
            </button>
          ) : null,
        )}
      </div>
      {panel("right")}
      {p.children}
    </section>
  );
}
