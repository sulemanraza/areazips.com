"use client";

import { HelpLine } from "@/components/ui/HelpLine";
import { useState, type Dispatch } from "react";
import { Tabs, tabPanelProps } from "@/components/ui/Tabs";
import type { ToolAction, ToolState } from "@/lib/search/tool-state";
import { CenterFields } from "./CenterFields";
import { PastePanel } from "./PastePanel";
import { RingControls } from "./RingControls";
import { SearchOptions } from "./SearchOptions";
import type { ZipSearch } from "./useZipSearch";

const FOOT = "Results update right away. Your searches stay in your browser.";

type Pane = "radius" | "paste";
const PANES = [
  { id: "radius" as const, label: "Radius search" },
  { id: "paste" as const, label: "Paste ZIP list" },
];

type Props = {
  s: ToolState;
  dispatch: Dispatch<ToolAction>;
  search: ZipSearch;
  stateOptions: readonly [string, string][];
  onMyLocation: () => void;
};

/** Left panel: radius settings or the paste list. */
export function ToolPanel({
  s,
  dispatch,
  search,
  stateOptions,
  onMyLocation,
}: Props) {
  const [pane, setPane] = useState<Pane>("radius");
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
            dispatch({ type: "submit" });
          }}
        >
          <CenterFields
            centers={s.centers}
            dispatch={dispatch}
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
        <PastePanel centers={search.centers} unit={s.unit} />
      </div>
      <HelpLine className="panel-foot" label="About this tool" text={FOOT} />
    </div>
  );
}
