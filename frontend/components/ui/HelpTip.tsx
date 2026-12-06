"use client";

import { useId, useRef, type ReactNode } from "react";
import { usePopoverPlace } from "@/components/ui/usePopoverPlace";

const POP_SIZE = { w: 260, h: 140 };

/**
 * Small "?" button with the helper text in a popover. Shown only in compact
 * mode (short screens, styles/tool-layout/help-smart.css): there the long helper texts
 * (class .help-full) are hidden and this button carries them, so no text is
 * lost. Tap or click opens it; Esc or a click outside closes it.
 */
export function HelpTip({
  label,
  children,
}: {
  /** Screen reader name, e.g. "About the center point". */
  label: string;
  children: ReactNode;
}) {
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  // A span (not a div): the tip may sit inside a <legend> or <label> text.
  const pop = useRef<HTMLSpanElement>(null);
  usePopoverPlace(btn, pop, POP_SIZE);
  return (
    <>
      <button
        ref={btn}
        type="button"
        className="help-q"
        popoverTarget={id}
        aria-label={label}
        title={label}
      >
        ?
      </button>
      <span ref={pop} id={id} popover="auto" className="help-pop" role="note">
        {children}
      </span>
    </>
  );
}
