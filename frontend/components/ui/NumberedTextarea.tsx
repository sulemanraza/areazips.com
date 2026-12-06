"use client";

import { memo, useRef, type TextareaHTMLAttributes } from "react";

type Props = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value"> & {
  value: string;
};

/** Lines in a text (newlines counted without splitting it into strings). */
function lineCount(text: string): number {
  let n = 1;
  for (let i = text.indexOf("\n"); i >= 0; i = text.indexOf("\n", i + 1)) n++;
  return n;
}

/** The numbers 1…lines; redrawn only when the line count changes. */
const Gutter = memo(function Gutter({
  lines,
  ref,
}: {
  lines: number;
  ref: React.Ref<HTMLDivElement>;
}) {
  return (
    <div className="numta-gutter" ref={ref} aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <span key={i}>{i + 1}</span>
      ))}
    </div>
  );
});

/**
 * Textarea with a grey line-number gutter, like a code editor. Lines never
 * wrap (one pasted line = one number), and the gutter scrolls with the text.
 * The numbers are the same ones the table and the map use ("Line 3").
 */
export function NumberedTextarea({ value, onScroll, ...rest }: Props) {
  const gutter = useRef<HTMLDivElement>(null);
  return (
    <div className="numta">
      <Gutter lines={lineCount(value)} ref={gutter} />
      <textarea
        {...rest}
        value={value}
        wrap="off"
        onScroll={(e) => {
          if (gutter.current)
            gutter.current.scrollTop = e.currentTarget.scrollTop;
          onScroll?.(e);
        }}
      />
    </div>
  );
}
