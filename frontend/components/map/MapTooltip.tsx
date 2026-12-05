"use client";

import {
  useImperativeHandle,
  useRef,
  useState,
  type ReactNode,
  type Ref,
} from "react";

export type MapTooltipHandle = {
  show: (content: ReactNode, clientX: number, clientY: number) => void;
  hide: () => void;
};

const OFFSET_PX = 14;
const TIP_WIDTH_PX = 210;

/**
 * Hover card on the map (desktop). The owner decides the text; the position is
 * set on the element directly so the map does not re-render.
 */
export function MapTooltip({ ref }: { ref: Ref<MapTooltipHandle> }) {
  const box = useRef<HTMLDivElement>(null);
  const [content, setContent] = useState<ReactNode>(null);

  useImperativeHandle(ref, () => ({
    show(next, clientX, clientY) {
      const el = box.current;
      const parent = el?.parentElement?.getBoundingClientRect();
      if (!el || !parent) return;
      let x = clientX - parent.left + OFFSET_PX;
      if (x + TIP_WIDTH_PX > parent.width) x -= TIP_WIDTH_PX + 2 * OFFSET_PX;
      el.style.transform = `translate(${Math.max(0, x)}px, ${clientY - parent.top + OFFSET_PX}px)`;
      setContent(next);
    },
    hide: () => setContent(null),
  }));

  return (
    <div ref={box} className="tip" hidden={!content} aria-hidden="true">
      {content}
    </div>
  );
}
