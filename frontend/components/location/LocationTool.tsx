"use client";

import { useCallback, useRef, useState } from "react";
import { PanelLayout } from "@/components/layout/PanelLayout";
import { MapLegend } from "@/components/map/MapLegend";
import { ZipMap, type ZipMapHandle } from "@/components/map/ZipMap";
import { ExportBar } from "@/components/ui/ExportBar";
import { Toast, useToast } from "@/components/ui/Toast";
import { useInView } from "@/components/ui/useInView";
import { zipTooltip } from "@/components/map/zipTooltip";
import { DATA_ERROR } from "@/lib/data/loaders";
import { copyText } from "@/lib/exports/clipboard";
import { formatCount } from "@/lib/search/totals";
import { LocationPanel } from "./LocationPanel";
import { LocationSide } from "./LocationSide";
import { LocationStats } from "./LocationStats";
import { LocationTable } from "./LocationTable";
import type { LocationToolData } from "./types";
import { useLocationData } from "./useLocationData";
import { useLocationExports } from "./useLocationExports";
import { useLocationTool } from "./useLocationTool";
import { useLocationView } from "./useLocationView";

const TOOL_ID = "loc-tool";

/** State / city page tool: filters | map of the ZIPs | ZIP list + details. */
export function LocationTool({ d }: { d: LocationToolData }) {
  const t = useLocationTool(TOOL_ID);
  const toolRef = useRef<HTMLElement>(null);
  const mapRef = useRef<ZipMapHandle>(null);
  const mapInView = useInView(toolRef, ".mapbox");
  const data = useLocationData(d, mapInView);
  const [hoverZip, setHoverZip] = useState<string | null>(null);
  const { message, show: toast } = useToast();

  const v = useLocationView(d, t, data, mapInView);
  const { shown, filterText } = v;
  const exports = useLocationExports({
    d,
    rows: shown,
    filterText,
    mapRef,
    toast,
  });

  const { select } = t;
  const onTapZip = useCallback(
    (zip: string) => select(zip === t.selected ? null : zip),
    [select, t.selected],
  );
  const onPickZip = useCallback(
    (zip: string) => {
      select(zip);
      mapRef.current?.showZip(zip, data.neighbors?.get(zip) ?? []);
    },
    [select, data.neighbors],
  );
  const onReset = useCallback(() => select(null), [select]);
  const onCopy = useCallback(
    async (zip: string) =>
      toast((await copyText(zip)) ? `Copied ${zip}` : "Copy failed"),
    [toast],
  );

  const loading = !data.rows;
  const emptyText = data.failed
    ? DATA_ERROR
    : loading
      ? "Loading ZIP codes…"
      : "No ZIP code matches these filters.";
  const summary = (
    <>
      <b>{formatCount(shown.length)}</b>
      {loading && !data.failed ? ` of ${formatCount(d.totals.zips)}` : ""} ZIP
      code{shown.length === 1 ? "" : "s"}
      {filterText ? ` · ${filterText}` : ""}
      {data.failed ? <span className="line-err"> · {DATA_ERROR}</span> : null}
    </>
  );

  return (
    <PanelLayout
      id={TOOL_ID}
      sectionRef={toolRef}
      className="card tool tool-page loctool"
      labelledBy="loc-tool-title"
      heading={
        <h2 id="loc-tool-title" className="sr-only">
          {d.place} ZIP code map and list
        </h2>
      }
      names={{ left: "filters", right: "list" }}
      summary={{ right: `${formatCount(shown.length)} ZIPs` }}
      left={<LocationPanel d={d} t={t} />}
      top={
        <LocationStats
          kind={d.kind}
          total={d.totals.zips}
          totals={v.totals}
          filtered={v.filtered}
          acsLabel={d.acsLabel}
          downtownZip={d.downtownZip}
          boroughs={!!d.boroughs}
        />
      }
      center={(layoutKey) => (
        <ZipMap
          ref={mapRef}
          scene={v.scene}
          off={v.off}
          selected={t.selected}
          hoverZip={hoverZip}
          onHoverZip={setHoverZip}
          onTapZip={onTapZip}
          onReset={onReset}
          tooltip={zipTooltip}
          legend={
            <MapLegend items={v.legend} title="County" note={v.legendNote} />
          }
          note="Click a ZIP to see its details"
          label={`Map of the ${d.place} ZIP codes, colored by county. The list next to it has the same ZIP codes.`}
          fitLabel={`Show all of ${d.name}`}
          layoutKey={layoutKey}
        />
      )}
      right={
        <LocationSide
          t={t}
          data={data}
          count={shown.length}
          acsLabel={d.acsLabel}
          onPickZip={onPickZip}
          onCopy={onCopy}
          list={
            <LocationTable
              kind={d.kind}
              rows={v.rows}
              listKey={v.listKey}
              sort={t.sort}
              onSort={t.setSort}
              centerLabel={d.center?.label ?? null}
              hudVersion={d.hudVersion}
              selected={t.selected}
              hoverZip={hoverZip}
              onHover={setHoverZip}
              onSelect={onTapZip}
              status={data.failed ? "error" : loading ? "loading" : "ready"}
              emptyText={emptyText}
              summary={summary}
              exportBar={
                <ExportBar
                  exports={exports}
                  label={`Export the ${d.place} ZIP codes`}
                  labels={{ copy: "Copy ZIPs" }}
                  notes={
                    <p className="exports-note">
                      Exports: the ZIP codes in the list, every column.
                    </p>
                  }
                />
              }
            />
          }
        />
      }
    >
      <Toast message={message} />
    </PanelLayout>
  );
}
