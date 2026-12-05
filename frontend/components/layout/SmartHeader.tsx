"use client";

import { useEffect, useRef, type ReactNode } from "react";
import {
  HEADER_SCROLL_SLACK_PX,
  headerVisible,
  inViewport,
  type Box,
} from "@/lib/ui/scroll-ui";
import { onScrollFrame, queueScrollFrame } from "./onScrollFrame";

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

    const update = (tools: readonly Box[]) => {
      const y = window.scrollY;
      if (Math.abs(y - anchorY) >= HEADER_SCROLL_SLACK_PX) {
        dir = y > anchorY ? 1 : -1;
        anchorY = y;
      }
      const headerH = el.offsetHeight;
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
    // Focus in / out: check on the next frame (focusout fires before focus lands).
    el.addEventListener("focusin", queueScrollFrame);
    el.addEventListener("focusout", queueScrollFrame);
    return () => {
      stop();
      el.removeEventListener("focusin", queueScrollFrame);
      el.removeEventListener("focusout", queueScrollFrame);
    };
  }, []);

  return (
    <header ref={ref} className="hdr">
      {children}
    </header>
  );
}
