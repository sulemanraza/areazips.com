"use client";

import type { Dispatch } from "react";
import { Icon, type IconName } from "@/components/Icon";
import type { Unit } from "@/lib/geo";
import type { InclusionMode } from "@/lib/inclusion";
import type { ToolAction } from "@/lib/tool-state";

const UNITS: { value: Unit; label: string }[] = [
  { value: "mi", label: "Miles (mi)" },
  { value: "km", label: "Kilometers (km)" },
];

const MODES: {
  value: InclusionMode;
  icon: IconName;
  title: string;
  note: string;
}[] = [
  {
    value: "center",
    icon: "mode-center",
    title: "Center is inside",
    note: "Default, fastest",
  },
  {
    value: "any",
    icon: "mode-any",
    title: "Any part is inside",
    note: "Also ZIPs that touch the edge",
  },
  {
    value: "entire",
    icon: "mode-entire",
    title: "Entire ZIP is inside",
    note: "Strictest",
  },
];

type Props = {
  unit: Unit;
  mode: InclusionMode;
  stateFilter: string | null;
  /** States found in the results: [code, name]. */
  stateOptions: readonly [string, string][];
  dispatch: Dispatch<ToolAction>;
};

/** Units, inclusion mode and state filter. */
export function SearchOptions({
  unit,
  mode,
  stateFilter,
  stateOptions,
  dispatch,
}: Props) {
  return (
    <>
      <fieldset className="fs">
        <legend className="cap">Distance units</legend>
        <div className="segs">
          {UNITS.map((u) => (
            <label key={u.value} className="seg">
              <input
                type="radio"
                name="unit"
                value={u.value}
                checked={unit === u.value}
                onChange={() => dispatch({ type: "setUnit", unit: u.value })}
              />
              <span>{u.label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="fs">
        <legend className="cap">Include a ZIP when</legend>
        <div className="modes">
          {MODES.map((m) => (
            <label key={m.value} className="mode">
              <input
                type="radio"
                name="mode"
                value={m.value}
                checked={mode === m.value}
                onChange={() => dispatch({ type: "setMode", mode: m.value })}
              />
              <span className="mode-box">
                <Icon name={m.icon} size={22} />
                <span className="mode-text">
                  {m.title}
                  <small>{m.note}</small>
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label className="cap" htmlFor="state-filter">
          State filter
        </label>
        <select
          id="state-filter"
          className="input"
          value={stateFilter ?? ""}
          onChange={(e) =>
            dispatch({ type: "setStateFilter", state: e.target.value || null })
          }
        >
          <option value="">All states</option>
          {stateOptions.map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
      </div>
    </>
  );
}
