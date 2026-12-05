"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PanelLayout } from "@/components/layout/PanelLayout";
import { MapLegend } from "@/components/map/MapLegend";
import { ZipMap, type ZipMapHandle } from "@/components/map/ZipMap";
import { Tabs, tabPanelProps } from "@/components/ui/Tabs";
import { Toast, useToast } from "@/components/ui/Toast";
import { DATA_ERROR, lookupZip } from "@/lib/data/loaders";
import { copyText } from "@/lib/exports/clipboard";
import {
  MAP_EXPORT_HEADER,
  MAP_EXPORT_WIDTHS,
  mapExportCells,
  mapExportFileBase,
  mapExportNotes,
  sortByZip,
} from "@/lib/exports/map-export";
import { useTableExports } from "@/components/ui/useTableExports";
import type { SceneZip } from "@/lib/map/map-scene";
import type { MapView } from "@/lib/map/map-view";
import type { LatLng, LngLatBox } from "@/lib/search/geo";
import { formatCount } from "@/lib/search/totals";
import { regionAt, zipsInBox } from "@/lib/search/zip-facts";
import { MAP_VIEW_DELAY_MS } from "@/lib/site";
import { InViewList } from "./InViewList";
import { MapToolPanel } from "./MapToolPanel";
import { useMapScene, type MapOptions } from "./useMapScene";
import { useMapTool } from "./useMapTool";
import { useMapToolData } from "./useMapToolData";
import { ZipDetail } from "./ZipDetail";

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

/** Hover card of a ZIP on the map. */
function tooltip({ zip: z }: SceneZip) {
  return (
    <>
      <b>{z.zip}</b> · {z.city}, {z.state}
      <br />
      {z.type === "po"
        ? "PO Box / unique ZIP (point only)"
        : `${z.pop === null ? "No population estimate" : `Pop. est. ${formatCount(z.pop)}`}${z.landSqMi === null ? "" : ` · ${z.landSqMi.toFixed(1)} sq mi`}`}
    </>
  );
}

/** The US ZIP code map tool: panel | map | detail card + ZIPs in view. */
export function ZipCodeMapTool({ acsLabel, stateNames }: Props) {
  const tool = useMapTool();
  const [opts, setOpts] = useState<MapOptions>(START_OPTIONS);
  const [hoverZip, setHoverZip] = useState<string | null>(null);
  const data = useMapToolData(tool.state, tool.selected !== null);
  const { scene, off, legend } = useMapScene(data, tool, opts);
  const mapRef = useRef<ZipMapHandle>(null);
  const { message, show: toast } = useToast();

  // The visible box, a moment after the map stops moving.
  const [box, setBox] = useState<LngLatBox | null>(null);
  const timer = useRef(0);
  const onView = useCallback((v: MapView) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setBox(v.bbox), MAP_VIEW_DELAY_MS);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const { zips, outline } = data;
  const byZip = useMemo(
    () => new Map((zips ?? []).map((z) => [z.zip, z])),
    [zips],
  );
  const { showZip, clearSelection, pickState, runQuery, setQuery } = tool;
  /** Show any ZIP (a neighbor may be in another state: that state loads). */
  const goToZip = useCallback(
    async (zip: string, fly: boolean) => {
      const rec = byZip.get(zip) ?? (await lookupZip(zip)).record;
      if (rec) showZip(rec, fly);
    },
    [byZip, showZip],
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
  const search = useCallback(
    (text: string) => {
      setQuery(text);
      void runQuery(text, tool.state);
    },
    [setQuery, runQuery, tool.state],
  );

  const inView = useMemo(() => {
    if (!zips || !box) return [];
    const shown = opts.po ? zips : zips.filter((z) => z.type === "area");
    return zipsInBox(shown, box);
  }, [zips, box, opts.po]);
  const stateName = tool.state ? (stateNames[tool.state] ?? "") : "";
  const exports = useTableExports({
    table: () => ({
      header: MAP_EXPORT_HEADER,
      rows: sortByZip(inView).map(mapExportCells),
      notes: mapExportNotes(
        `${stateName || "United States"}, the part of the map on screen`,
        acsLabel,
        new Date(),
      ),
      widths: MAP_EXPORT_WIDTHS,
    }),
    fileBase: mapExportFileBase(tool.state),
    copyText: (t) => t.rows.map((r) => r[0]).join(", "),
    noun: "ZIP code",
    toast,
  });
  const stateOptions = useMemo(
    () => Object.entries(stateNames).sort((a, b) => a[1].localeCompare(b[1])),
    [stateNames],
  );
  const emptyText = !tool.state
    ? "Pick a state or search to list its ZIP codes."
    : data.status === "error"
      ? DATA_ERROR
      : data.status === "loading"
        ? "Loading ZIP codes…"
        : "No ZIP codes in this part of the map.";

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
          error={tool.error}
          busy={tool.busy}
          state={tool.state}
          onState={pickState}
          stateOptions={stateOptions}
          opts={opts}
          onOpts={setOpts}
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
          tooltip={tooltip}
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
        <div
          className="side"
          data-status={data.status}
          data-state={tool.state ?? ""}
          data-tab={tool.tab}
        >
          <Tabs
            items={[
              { id: "details", label: "ZIP details" },
              {
                id: "list",
                label: (
                  <>
                    ZIPs in view{" "}
                    <span className="count" data-inview-count={inView.length}>
                      {formatCount(inView.length)}
                    </span>
                  </>
                ),
              },
            ]}
            selected={tool.tab}
            onSelect={tool.setTab}
            idPrefix="side"
            label="ZIP details or the ZIPs in view"
            className="tabs"
          />
          <div
            {...tabPanelProps("side", "details")}
            className="side-panel"
            hidden={tool.tab !== "details"}
          >
            <ZipDetail
              data={data}
              tool={tool}
              acsLabel={acsLabel}
              onPickZip={(zip) => void goToZip(zip, true)}
              onSearch={search}
              onCopy={async (zip) =>
                toast((await copyText(zip)) ? `Copied ${zip}` : "Copy failed")
              }
            />
          </div>
          <div
            {...tabPanelProps("side", "list")}
            className="side-panel"
            hidden={tool.tab !== "list"}
          >
            <InViewList
              rows={inView}
              emptyText={emptyText}
              selected={tool.selected}
              hoverZip={hoverZip}
              onHover={setHoverZip}
              onSelect={(zip) => onTapZip(zip)}
              exports={exports}
            />
          </div>
        </div>
      }
    >
      <Toast message={message} />
    </PanelLayout>
  );
}
