"use client";

import { useState, type Dispatch } from "react";
import type { Unit } from "@/lib/geo";
import {
  MAX_RINGS,
  RADIUS_MAX,
  RADIUS_MIN,
  RADIUS_SLIDER_MAX,
  RADIUS_STEP,
} from "@/lib/site";
import type { ToolAction } from "@/lib/tool-state";

type Props = {
  rings: readonly number[];
  unit: Unit;
  /** Several centers: rings are not color-coded (colors show the center). */
  multi: boolean;
  dispatch: Dispatch<ToolAction>;
};

const COUNTS = Array.from({ length: MAX_RINGS }, (_, i) => i + 1);

/** 1–3 rings, each with a slider and a number box kept in sync; sorted when a value is committed. */
export function RingControls({ rings, unit, multi, dispatch }: Props) {
  const sliderMax = RADIUS_SLIDER_MAX[unit];
  const set = (index: number, raw: string) => {
    const value = Number(raw);
    if (raw !== "" && Number.isFinite(value) && value > 0)
      dispatch({ type: "setRing", index, value });
  };
  const sort = () => dispatch({ type: "sortRings" });
  return (
    <fieldset className="fs">
      <legend className="cap">Rings</legend>
      <div className="segs">
        {COUNTS.map((n) => (
          <label key={n} className="seg">
            <input
              type="radio"
              name="ring-count"
              value={n}
              checked={rings.length === n}
              onChange={() => dispatch({ type: "setRingCount", count: n })}
            />
            <span>
              {n} ring{n > 1 ? "s" : ""}
            </span>
          </label>
        ))}
      </div>
      {rings.map((r, i) => (
        <div className="ring-row" key={i}>
          <span
            className={multi ? "cdot muted-dot" : `cdot r${i}`}
            aria-hidden="true"
          />
          <input
            type="range"
            min={1}
            max={sliderMax}
            step={1}
            value={Math.min(r, sliderMax)}
            aria-label={`Ring ${i + 1} radius slider`}
            onChange={(e) => set(i, e.target.value)}
            onPointerUp={sort}
            onKeyUp={sort}
          />
          <RadiusBox
            value={r}
            label={`Ring ${i + 1} radius in ${unit === "mi" ? "miles" : "kilometers"}`}
            onValue={(raw) => set(i, raw)}
            onDone={sort}
          />
          <span className="u">{unit}</span>
        </div>
      ))}
    </fieldset>
  );
}

type BoxProps = {
  value: number;
  label: string;
  onValue: (raw: string) => void;
  onDone: () => void;
};

/** Number box that keeps what is being typed ("7.", "") until it is a valid radius. */
function RadiusBox({ value, label, onValue, onDone }: BoxProps) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      className="input"
      type="number"
      inputMode="decimal"
      min={RADIUS_MIN}
      max={RADIUS_MAX}
      step={RADIUS_STEP}
      value={draft ?? String(value)}
      aria-label={label}
      onChange={(e) => {
        setDraft(e.target.value);
        onValue(e.target.value);
      }}
      onBlur={() => {
        setDraft(null);
        onDone();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          setDraft(null);
          onDone();
        }
      }}
    />
  );
}
