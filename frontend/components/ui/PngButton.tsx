"use client";

import { useId, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { usePopoverPlace } from "@/components/ui/usePopoverPlace";
import {
  DEFAULT_PNG_OPTIONS,
  PNG_SIZES,
  PNG_TITLE_MAX,
  type PngOptions,
  type PngSize,
} from "@/lib/map/png-layout";

type Props = {
  label: string;
  disabled: boolean;
  onDownload: (opts: PngOptions) => void;
};

/** Popover size (px): room it needs next to the button. */
const POP_SIZE = { w: 300, h: 360 };

/**
 * "Map PNG" button with a small options popover: size, optional title, map
 * key on / off. Uses the browser's popover (top layer: never cut off by a
 * panel; Esc and a click outside close it). Its place is set from the
 * button's position (CSS variables, like the map tooltip).
 */
export function PngButton({ label, disabled, onDownload }: Props) {
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const [opts, setOpts] = useState<PngOptions>(DEFAULT_PNG_OPTIONS);

  usePopoverPlace(btn, pop, POP_SIZE);

  const set = (o: Partial<PngOptions>) => setOpts((v) => ({ ...v, ...o }));
  return (
    <>
      <button
        ref={btn}
        type="button"
        className="btn"
        disabled={disabled}
        data-export="png"
        popoverTarget={id}
        aria-haspopup="dialog"
      >
        <Icon name="image" size={16} />
        {label}
      </button>
      <div
        ref={pop}
        id={id}
        popover="auto"
        className="png-pop"
        role="dialog"
        aria-label="Map picture options"
      >
        <form
          className="png-form"
          onSubmit={(e) => {
            e.preventDefault();
            pop.current?.hidePopover();
            onDownload({ ...opts, title: opts.title.trim() });
          }}
        >
          <fieldset>
            <legend>Size</legend>
            {(Object.keys(PNG_SIZES) as PngSize[]).map((s) => (
              <label key={s} className="png-opt">
                <input
                  type="radio"
                  name={`${id}-size`}
                  value={s}
                  checked={opts.size === s}
                  onChange={() => set({ size: s })}
                />
                {PNG_SIZES[s].label}
              </label>
            ))}
          </fieldset>
          <label className="png-title">
            Title (optional)
            <input
              className="input"
              type="text"
              maxLength={PNG_TITLE_MAX}
              value={opts.title}
              onChange={(e) => set({ title: e.target.value })}
              data-png-title
            />
          </label>
          <label className="png-opt">
            <input
              type="checkbox"
              checked={opts.legend}
              onChange={(e) => set({ legend: e.target.checked })}
              data-png-legend
            />
            Show map key
          </label>
          <button type="submit" className="btn btn-brand" data-png-download>
            <Icon name="download" size={16} />
            Download PNG
          </button>
        </form>
      </div>
    </>
  );
}
