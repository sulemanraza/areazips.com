"use client";

import { useEffect, useRef } from "react";
import { Icon } from "@/components/Icon";
import { backToTopVisible } from "@/lib/scroll-ui";
import { onScrollFrame, toolBoxes } from "./onScrollFrame";

function reducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Round "Back to top" button, bottom right. Shown after about one screen of
 * scrolling; hidden while it would cover a tool box (map buttons, street map
 * switch, exports, table). Hidden = visibility hidden, so it stays measurable
 * but is out of the tab order.
 */
export function BackToTop() {
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return onScrollFrame(() => {
      const show = backToTopVisible(
        window.scrollY,
        window.innerHeight,
        el.getBoundingClientRect(),
        toolBoxes(),
      );
      el.toggleAttribute("data-shown", show);
    });
  }, []);

  return (
    <button
      ref={ref}
      type="button"
      className="to-top"
      aria-label="Back to top"
      title="Back to top"
      onClick={() =>
        window.scrollTo({
          top: 0,
          behavior: reducedMotion() ? "instant" : "smooth",
        })
      }
    >
      <Icon name="arrow-up" size={18} />
    </button>
  );
}
