"use client";

import type { Dispatch } from "react";
import { HelpTip } from "@/components/ui/HelpTip";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Segmented, type SegmentedOption } from "@/components/ui/Segmented";
import type { Unit } from "@/lib/search/geo";
import {
  INCLUSION_MODE_TITLES,
  type InclusionMode,
} from "@/lib/search/inclusion";
import type { ToolAction } from "@/lib/search/tool-state";

const UNITS: SegmentedOption<Unit>[] = [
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
    title: INCLUSION_MODE_TITLES.center,
    note: "Default, fastest",
  },
  {
    value: "any",
    icon: "mode-any",
    title: INCLUSION_MODE_TITLES.any,
    note: "Also ZIPs that touch the edge",
  },
  {
    value: "entire",
    icon: "mode-entire",
    title: INCLUSION_MODE_TITLES.entire,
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
        <Segmented
          name="unit"
          options={UNITS}
          value={unit}
          onChange={(u) => dispatch({ type: "setUnit", unit: u })}
        />
      </fieldset>
      <fieldset className="fs">
        <legend className="cap">
          Include a ZIP when{" "}
          <HelpTip label="About the include options" note>
            {MODES.map((m) => `${m.title}: ${m.note}.`).join(" ")}
          </HelpTip>
        </legend>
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
                  <small className="help-full note">{m.note}</small>
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="state-field">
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
