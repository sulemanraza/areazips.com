"use client";

import { track } from "@/lib/analytics/track";
import { ZipStats } from "./ZipStats";
import { useCallback, useMemo, useRef, useState } from "react";
import { PanelLayout } from "@/components/layout/PanelLayout";
import { MapLegend } from "@/components/map/MapLegend";
import { ZipMap, type ZipMapHandle } from "@/components/map/ZipMap";
import { Toast, useToast } from "@/components/ui/Toast";
import { DATA_ERROR, lookupZip } from "@/lib/data/loaders";
import { copyText } from "@/lib/exports/clipboard";
import type { LatLng } from "@/lib/search/geo";
import { formatCount } from "@/lib/search/totals";
import { regionAt } from "@/lib/search/zip-facts";
import { MapSidePanel } from "./MapSidePanel";
import { MapToolPanel } from "./MapToolPanel";
import { useInViewZips } from "./useInViewZips";
import { useMapExports } from "./useMapExports";
import { useMapScene, type MapOptions } from "./useMapScene";
import { useMapTool } from "./useMapTool";
import { useMapToolData } from "./useMapToolData";
import { zipTooltip } from "@/components/map/zipTooltip";

type Props = {
  /** e.g. "ACS 5-year 2020–2024". */
  acsLabel: string;
  /** Lowercase state code → name (all states in the data). */
  stateNames: Readonly<Record<string, string>>;
};

const START_OPTIONS: MapOptions = {
  color: "population",
  labels: true,
  po: true,
};

/** The US ZIP code map tool: panel | map | detail card + ZIPs in view. */
export function ZipCodeMapTool({ acsLabel, stateNames }: Props) {
  const tool = useMapTool();
  const [opts, setOpts] = useState<MapOptions>(START_OPTIONS);
  const [hoverZip, setHoverZip] = useState<string | null>(null);
  const data = useMapToolData(tool.state, tool.selected !== null);
  const { scene, off, legend } = useMapScene(data, tool, opts);
  const mapRef = useRef<ZipMapHandle>(null);
  const { message, show: toast } = useToast();

  const { zips, outline } = data;
  const { inView, onView } = useInViewZips(zips, opts.po);
  const byZip = useMemo(
    () => new Map((zips ?? []).map((z) => [z.zip, z])),
    [zips],
  );
  const { showZip, clearSelection, pickState, runQuery, setQuery } = tool;
  /** Show any ZIP (a neighbor may be in another state: that state loads). */
  const goToZip = useCallback(
    async (zip: string, fly: boolean) => {
      try {
        const rec = byZip.get(zip) ?? (await lookupZip(zip)).record;
        if (rec) showZip(rec, fly);
      } catch {
        toast(DATA_ERROR); // network / data file failed: say so, never fail silently
      }
    },
    [byZip, showZip, toast],
  );
  const onTapZip = useCallback(
    (zip: string) => {
      if (zip === tool.selected) clearSelection();
      else void goToZip(zip, false);
    },
    [tool.selected, clearSelection, goToZip],
  );
  const onTapPoint = useCallback(
    (point: LatLng) => {
      const code = outline ? regionAt(point, outline) : null;
      if (code && code !== tool.state) pickState(code);
      else clearSelection();
    },
    [outline, tool.state, pickState, clearSelection],
  );
  const onPickState = useCallback(
    (code: string | null) => {
      if (code) track("tool_search", { tool: "zip_map", mode: "state" });
      pickState(code);
    },
    [pickState],
  );
  const search = useCallback(
    (text: string) => {
      setQuery(text);
      // Counted only when found: empty or wrong input sends nothing.
      void runQuery(text, tool.state).then(
        (ok) => ok && track("tool_search", { tool: "zip_map", mode: "search" }),
      );
    },
    [setQuery, runQuery, tool.state],
  );

  const exports = useMapExports({
    inView,
    shapes: data.shapes,
    state: tool.state,
    stateName: tool.state ? (stateNames[tool.state] ?? "") : "",
    stateNames,
    acsLabel,
    mapRef,
    toast,
  });
  const stateOptions = useMemo(
    () => Object.entries(stateNames).sort((a, b) => a[1].localeCompare(b[1])),
    [stateNames],
  );
  const onCopy = useCallback(
    async (zip: string) =>
      toast((await copyText(zip)) ? `Copied ${zip}` : "Copy failed"),
    [toast],
  );

  return (
    <PanelLayout
      id="map-tool"
      className="card tool maptool"
      labelledBy="map-tool-title"
      heading={
        <h2 id="map-tool-title" className="sr-only">
          Interactive US ZIP code map
        </h2>
      }
      names={{ left: "controls", right: "details" }}
      summary={{ right: `${formatCount(inView.length)} in view` }}
      left={
        <MapToolPanel
          query={tool.query}
          onQuery={setQuery}
          onSearch={() => search(tool.query)}
          onPick={search}
          error={tool.error}
          choices={tool.choices}
          busy={tool.busy}
          state={tool.state}
          onState={onPickState}
          stateOptions={stateOptions}
          opts={opts}
          onOpts={setOpts}
        />
      }
      top={
        <ZipStats
          record={tool.selected ? (byZip.get(tool.selected) ?? null) : null}
          inView={inView}
          acsLabel={acsLabel}
        />
      }
      center={(layoutKey) => (
        <ZipMap
          ref={mapRef}
          scene={scene}
          off={off}
          selected={tool.selected}
          hoverZip={hoverZip}
          onHoverZip={setHoverZip}
          onTapZip={onTapZip}
          onTapPoint={onTapPoint}
          onReset={clearSelection}
          onView={onView}
          tooltip={zipTooltip}
          legend={<MapLegend {...legend} />}
          note={
            tool.state
              ? "Click a ZIP to see its details"
              : "Click a state or search to load ZIP codes"
          }
          label="Map of US ZIP code areas. Click a ZIP to see its details; the list of ZIP codes in view has the same ZIPs."
          fitLabel="Show the whole area"
          layoutKey={layoutKey}
        />
      )}
      right={
        <MapSidePanel
          tool={tool}
          data={data}
          acsLabel={acsLabel}
          inView={inView}
          exports={exports}
          hoverZip={hoverZip}
          onHover={setHoverZip}
          onTapZip={onTapZip}
          onPickZip={(zip) => void goToZip(zip, true)}
          onSearch={search}
          onCopy={onCopy}
        />
      }
    >
      <Toast message={message} />
    </PanelLayout>
  );
}
