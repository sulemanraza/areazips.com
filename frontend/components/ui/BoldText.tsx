import { Fragment } from "react";
import { boldParts } from "@/lib/ui/bold-marks";

/** Renders a text with **bold** marks (lib/ui/bold-marks.ts). */
export function BoldText({ text }: { text: string }) {
  return (
    <>
      {boldParts(text).map((p, i) =>
        p.bold ? (
          <b key={i}>{p.text}</b>
        ) : (
          <Fragment key={i}>{p.text}</Fragment>
        ),
      )}
    </>
  );
}
