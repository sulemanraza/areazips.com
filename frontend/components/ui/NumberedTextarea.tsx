"use client";

import { useRef, type TextareaHTMLAttributes } from "react";

type Props = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value"> & {
  value: string;
};

/**
 * Textarea with a grey line-number gutter, like a code editor. Lines never
 * wrap (one pasted line = one number), and the gutter scrolls with the text.
 * The numbers are the same ones the table and the map use ("Line 3").
 */
export function NumberedTextarea({ value, onScroll, ...rest }: Props) {
  const gutter = useRef<HTMLDivElement>(null);
  const lines = Math.max(1, value.split("\n").length);
  return (
    <div className="numta">
      <div className="numta-gutter" ref={gutter} aria-hidden="true">
        {Array.from({ length: lines }, (_, i) => (
          <span key={i}>{i + 1}</span>
        ))}
      </div>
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
