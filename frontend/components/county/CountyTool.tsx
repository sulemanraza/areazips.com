"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { PanelLayout } from "@/components/layout/PanelLayout";
import { MapLegend, type LegendItem } from "@/components/map/MapLegend";
import { useStateOutlines } from "@/components/map/useStateOutlines";
import { zipCountyTooltip } from "@/components/map/zipCountyTooltip";
import { ZipMap, type ZipMapHandle } from "@/components/map/ZipMap";
import { Toast, useToast } from "@/components/ui/Toast";
import { useInView } from "@/components/ui/useInView";
import { NO_ZIP_SET } from "@/lib/map/map-scene";
import { formatCount } from "@/lib/search/totals";
import { zipsInCounty } from "@/lib/us/county-shares";
import { CountyPanel } from "./CountyPanel";
import { CountyStats } from "./CountyStats";
import { MapColumn } from "@/components/map/MapColumn";
import { CountySide } from "./CountySide";
import { useCountyExports, type CountyTab } from "./useCountyExports";
import { useCountyScene } from "./useCountyScene";
import { useCountyTool } from "./useCountyTool";

/** Counties listed on the map key; the rest are summed up in its note. */
const LEGEND_MAX = 6;

type Props = {
  /** Lowercase state code → name (all states in the data). */
  stateNames: Readonly<Record<string, string>>;
};

/** County by ZIP code: panel | map of the county | result or bulk table. */
export function CountyTool({ stateNames }: Props) {
  const t = useCountyTool();
  const [hoverZip, setHoverZip] = useState<string | null>(null);
  const { message, show: toast } = useToast();
  const single = t.mode === "single";
  const toolRef = useRef<HTMLElement>(null);
  const mapInView = useInView(toolRef, ".mapbox");
  const { scene: countyMap, counties } = useCountyScene(t, mapInView);
  const scene = useStateOutlines(countyMap, mapInView);

  const legend = useMemo<LegendItem[]>(
    () =>
      counties.slice(0, LEGEND_MAX).map((c) => ({
        cls: c.paint,
        label: c.name,
        shape: "swatch" as const,
      })),
    [counties],
  );
  const extra = counties.length - LEGEND_MAX;
  const legendNote =
    extra > 0
      ? `and ${extra} more`
      : single && t.result
        ? `Yellow outline: ZIP ${t.result.record.zip}`
        : undefined;

  const r = t.result;
  const others = useMemo(
    () =>
      r ? zipsInCounty(r.stateZips, r.answer.county.fips, r.record.zip) : [],
    [r],
  );
  const [tab, setTab] = useState<CountyTab>("details");
  const mapRef = useRef<ZipMapHandle>(null);
  const exports = useCountyExports({ t, tab, others, mapRef, toast });
  const { lookup } = t;
  const onTapZip = useCallback(
    (zip: string) => {
      if (!single) return;
      setTab("details");
      void lookup(zip);
    },
    [single, lookup],
  );

  const found = (t.bulk?.rows ?? []).filter((r) => r.record).length;
  const stateName = t.result
    ? (stateNames[t.result.record.state.toLowerCase()] ?? t.result.record.state)
    : "";
  return (
    <PanelLayout
      id="county-tool"
      sectionRef={toolRef}
      className={`card tool tool-page countytool${single ? "" : " is-bulk"}`}
      labelledBy="county-tool-title"
      heading={
        <h2 id="county-tool-title" className="sr-only">
          County by ZIP code lookup
        </h2>
      }
      names={{ left: "inputs", right: "result" }}
      summary={{
        right: single
          ? (t.result?.record.zip ?? "Result")
          : `${formatCount(found)} rows`,
      }}
      left={<CountyPanel t={t} />}
      center={(layoutKey) => (
        <MapColumn stats={<CountyStats t={t} />}>
          <ZipMap
            ref={mapRef}
            scene={scene}
            off={NO_ZIP_SET}
            selected={single ? (t.result?.record.zip ?? null) : null}
            hoverZip={hoverZip}
            onHoverZip={setHoverZip}
            onTapZip={onTapZip}
            tooltip={zipCountyTooltip}
            legend={
              <MapLegend items={legend} title="County" note={legendNote} />
            }
            note={
              single
                ? "Click a ZIP to look it up"
                : "Each dot is a ZIP from your list"
            }
            label="Map of the ZIP codes in the county, colored by county. The result panel has the same information."
            fitLabel="Show the county"
            layoutKey={layoutKey}
          />
        </MapColumn>
      )}
      right={
        <CountySide
          t={t}
          tab={tab}
          onTab={setTab}
          others={others}
          stateName={stateName}
          exports={exports}
          onPickZip={(zip) => {
            setTab("details");
            void lookup(zip);
          }}
        />
      }
    >
      <Toast message={message} />
    </PanelLayout>
  );
}
