"use client";

import { useId, useRef, type ReactNode } from "react";
import { usePopoverPlace } from "@/components/ui/usePopoverPlace";

/**
 * Small "?" button with the helper text in a popover, next to a label. Shown
 * only when its panel is short of space (data-fit "help"; the stats bar: short
 * screens), styles/tool-layout/help-smart.css: then the long helper texts
 * (.help-full) are hidden and this button carries them, so no text is lost. Tap or click opens it; Esc or a click outside closes it.
 */
export function HelpTip({
  label,
  children,
  note = false,
  always = false,
}: {
  /** Screen reader name, e.g. "About the center point". */
  label: string;
  children: ReactNode;
  /** For small notes (.help-full.note): shown from step "notes" on. */
  note?: boolean;
  /** Shown at every size (not only in compact mode): the text is not on the page anywhere else. */
  always?: boolean;
}) {
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  // A span (not a div): the tip may sit inside a <legend> or <label> text.
  const pop = useRef<HTMLSpanElement>(null);
  usePopoverPlace(btn, pop);
  return (
    <>
      <button
        ref={btn}
        type="button"
        className={`help-q${note ? " note-q" : ""}${always ? " always" : ""}`}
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
