"use client";

import { useEffect, useRef } from "react";
import { Icon } from "@/components/ui/Icon";
import { prefersReducedMotion } from "@/lib/ui/browser-prefs";
import { backToTopVisible } from "@/lib/ui/scroll-ui";
import { onScrollFrame } from "./onScrollFrame";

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
    return onScrollFrame((tools) => {
      const show = backToTopVisible(
        window.scrollY,
        window.innerHeight,
        el.getBoundingClientRect(),
        tools,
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
      onClick={(e) => {
        window.scrollTo({
          top: 0,
          behavior: prefersReducedMotion() ? "instant" : "smooth",
        });
        // Keyboard (detail 0): continue from the top of the page, at the skip
        // link, not from the footer (GUI audit #22). A mouse click keeps focus
        // where it is (the skip link would show itself).
        if (e.detail === 0)
          document
            .querySelector<HTMLElement>(".skip")
            ?.focus({ preventScroll: true });
      }}
    >
      <Icon name="arrow-up" size={18} />
    </button>
  );
}
