"use client";

import { useEffect, useRef, type ReactNode } from "react";
import {
  HEADER_SCROLL_SLACK_PX,
  headerVisible,
  inViewport,
} from "@/lib/scroll-ui";
import { onScrollFrame, toolBoxes } from "./onScrollFrame";

/**
 * The site <header>, sticky but out of the way: it scrolls away going down,
 * comes back going up, and never covers a tool box ([data-tool]). Focus inside
 * it (Tab, open menu) always shows it. Rules: headerVisible in lib/scroll-ui.
 */
export function SmartHeader({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let visible = true;
    let anchorY = window.scrollY;
    let dir: -1 | 0 | 1 = 0;

    const update = () => {
      const y = window.scrollY;
      if (Math.abs(y - anchorY) >= HEADER_SCROLL_SLACK_PX) {
        dir = y > anchorY ? 1 : -1;
        anchorY = y;
      }
      const headerH = el.offsetHeight;
      const tools = toolBoxes();
      visible = headerVisible({
        visible,
        y,
        dir,
        headerH,
        toolInView: tools.some((t) => inViewport(t, window.innerHeight)),
        toolUnderHeader: tools.some((t) => t.top < headerH && t.bottom > 0),
        pinned: el.contains(document.activeElement),
      });
      el.toggleAttribute("data-hidden", !visible);
    };

    const stop = onScrollFrame(update);
    el.addEventListener("focusin", update);
    // focusout fires before focus lands elsewhere: check on the next frame.
    const onFocusOut = () => requestAnimationFrame(update);
    el.addEventListener("focusout", onFocusOut);
    return () => {
      stop();
      el.removeEventListener("focusin", update);
      el.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  return (
    <header ref={ref} className="hdr">
      {children}
    </header>
  );
}
