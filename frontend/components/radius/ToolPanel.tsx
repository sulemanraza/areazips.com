"use client";

import { useState, type Dispatch } from "react";
import { Tabs, tabPanelProps } from "@/components/ui/Tabs";
import type { LatLng } from "@/lib/geo";
import type { ToolAction, ToolState } from "@/lib/tool-state";
import { CenterFields } from "./CenterFields";
import { PastePanel } from "./PastePanel";
import { RingControls } from "./RingControls";
import { SearchOptions } from "./SearchOptions";

type Pane = "radius" | "paste";
const PANES = [
  { id: "radius" as const, label: "Radius search" },
  { id: "paste" as const, label: "Paste ZIP list" },
];

type Props = {
  s: ToolState;
  dispatch: Dispatch<ToolAction>;
  points: readonly LatLng[];
  stateOptions: readonly [string, string][];
  onCommit: (id: number, query: string, submit?: boolean) => void;
  onMyLocation: () => void;
};

/** Left panel: radius settings or the paste list. */
export function ToolPanel({
  s,
  dispatch,
  points,
  stateOptions,
  onCommit,
  onMyLocation,
}: Props) {
  const [pane, setPane] = useState<Pane>("radius");
  const labels = s.centers.filter((c) => c.point).map((c) => c.query.trim());
  return (
    <div className="panel">
      <Tabs
        items={PANES}
        selected={pane}
        onSelect={setPane}
        idPrefix="pane"
        label="Search type"
        className="segs seg-tabs"
      />
      <div {...tabPanelProps("pane", "radius")} hidden={pane !== "radius"}>
        <form
          aria-label="Radius search settings"
          className="pane-form"
          onSubmit={(e) => {
            e.preventDefault();
            s.centers.forEach((c) => onCommit(c.id, c.query, true));
          }}
        >
          <CenterFields
            centers={s.centers}
            dispatch={dispatch}
            onCommit={onCommit}
            onMyLocation={onMyLocation}
          />
          <RingControls
            rings={s.rings}
            unit={s.unit}
            multi={s.centers.length > 1}
            dispatch={dispatch}
          />
          <SearchOptions
            unit={s.unit}
            mode={s.mode}
            stateFilter={s.stateFilter}
            stateOptions={stateOptions}
            dispatch={dispatch}
          />
          <button type="submit" className="sr-only">
            Find ZIP codes
          </button>
        </form>
      </div>
      <div {...tabPanelProps("pane", "paste")} hidden={pane !== "paste"}>
        <PastePanel points={points} pointLabels={labels} unit={s.unit} />
      </div>
      <p className="panel-foot">
        Results update right away. Your searches stay in your browser.
      </p>
    </div>
  );
}
