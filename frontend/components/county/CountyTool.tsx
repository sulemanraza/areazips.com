"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { PanelLayout } from "@/components/layout/PanelLayout";
import { MapLegend, type LegendItem } from "@/components/map/MapLegend";
import { ZipMap } from "@/components/map/ZipMap";
import { Toast, useToast } from "@/components/ui/Toast";
import { useAsyncValue } from "@/components/ui/useAsyncValue";
import { useInView } from "@/components/ui/useInView";
import { useTableExports } from "@/components/ui/useTableExports";
import {
  loadDetailForPrefixes,
  loadDetailIndex,
  loadStatesOutline,
} from "@/lib/data/loaders";
import { copyText } from "@/lib/exports/clipboard";
import { countyExportTable } from "@/lib/exports/county-export";
import {
  countyBulkScene,
  countySingleScene,
  shapePrefixes,
} from "@/lib/map/county-scene";
import { DETAIL_MAX_KB } from "@/lib/site";
import { withStateOutlines, type SceneZip } from "@/lib/map/map-scene";
import { formatCount } from "@/lib/search/totals";
import { countyAnswer } from "@/lib/us/county-shares";
import { BulkCountyTable } from "./BulkCountyTable";
import { CountyPanel } from "./CountyPanel";
import { CountyResult } from "./CountyResult";
import { useCountyTool, type CountyTool as Tool } from "./useCountyTool";

const NO_OFF: ReadonlySet<string> = new Set();
/** Counties listed on the map key; the rest are summed up in its note. */
const LEGEND_MAX = 6;

function tooltip({ zip: z }: SceneZip) {
  return (
    <>
      <b>{z.zip}</b> · {z.city}, {z.state}
      <br />
      {z.county}
    </>
  );
}

/** Counties shown for a looked-up ZIP: main county first, then the others it reaches. */
function countiesOf(r: NonNullable<Tool["result"]>) {
  const a = countyAnswer(r.record, r.splits.zips.get(r.record.zip) ?? null);
  return [a.county, ...a.others];
}

/**
 * Detailed shapes of only the ZIP3 chunks the shown counties need (index +
 * a few ~30 KB files, within DETAIL_MAX_KB), loaded in idle time once the map
 * is near the screen. Until then the map shows the ZIPs as dots.
 */
async function loadCountyShapes(r: NonNullable<Tool["result"]>) {
  const index = await loadDetailIndex();
  const sizes = Object.fromEntries(
    Object.entries(index).map(([p, e]) => [p, e[4]]),
  );
  const zips = countySingleScene(
    r.record,
    countiesOf(r),
    r.stateZips,
    null,
  ).scene.area.map((s) => s.zip);
  return loadDetailForPrefixes(
    shapePrefixes(zips, r.record.zip, sizes, DETAIL_MAX_KB),
  );
}

/** Scene of the current mode: the looked-up ZIP's counties, or the bulk points. */
function useCountyScene(t: Tool, mapInView: boolean) {
  const single = t.mode === "single";
  const r = t.result;
  const key =
    single && r && mapInView
      ? `${r.record.zip}|${countiesOf(r)
          .map((c) => c.fips)
          .join(",")}`
      : null;
  const shapes = useAsyncValue(key, () => loadCountyShapes(r!), {
    idle: true,
  });
  return useMemo(() => {
    if (single) {
      if (!r) return countyBulkScene([], "");
      return countySingleScene(
        r.record,
        countiesOf(r),
        r.stateZips,
        shapes.value,
      );
    }
    const found = (t.bulk?.rows ?? []).flatMap((row) =>
      row.record
        ? [
            {
              record: row.record,
              county: countyAnswer(
                row.record,
                row.splits?.zips.get(row.zip) ?? null,
              ).county,
            },
          ]
        : [],
    );
    return countyBulkScene(found, `${found.length}|${found[0]?.record.zip}`);
  }, [single, r, t.bulk, shapes.value]);
}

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
  // US state outlines (8 KB) as a light background, once the map is in view.
  const outline = useAsyncValue(
    mapInView ? "outline" : null,
    loadStatesOutline,
    { idle: true },
  );
  const scene = useMemo(
    () => withStateOutlines(countyMap, outline.value),
    [countyMap, outline.value],
  );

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

  const exports = useTableExports({
    table: () =>
      countyExportTable(
        t.bulk?.rows ?? [],
        t.bulk?.invalid.length ?? 0,
        new Date(),
      ),
    fileBase: "areazips-county-by-zip",
    noun: "ZIP code",
    toast,
  });
  const onCopy = useCallback(
    async (text: string) =>
      toast((await copyText(text)) ? "Result copied" : "Copy failed"),
    [toast],
  );
  const { lookup } = t;
  const onTapZip = useCallback(
    (zip: string) => {
      if (single) void lookup(zip);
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
      className={`card tool countytool${single ? "" : " is-bulk"}`}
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
        <ZipMap
          scene={scene}
          off={NO_OFF}
          selected={single ? (t.result?.record.zip ?? null) : null}
          hoverZip={hoverZip}
          onHoverZip={setHoverZip}
          onTapZip={onTapZip}
          tooltip={tooltip}
          legend={<MapLegend items={legend} title="County" note={legendNote} />}
          note={
            single
              ? "Click a ZIP to look it up"
              : "Each dot is a ZIP from your list"
          }
          label="Map of the ZIP codes in the county, colored by county. The result panel has the same information."
          fitLabel="Show the county"
          layoutKey={layoutKey}
        />
      )}
      right={
        <div className="side dist-side" data-mode={t.mode}>
          {single ? (
            <CountyResult
              result={t.result}
              status={t.status}
              stateName={stateName}
              onPickZip={(zip) => void t.lookup(zip)}
              onCopy={onCopy}
            />
          ) : (
            <BulkCountyTable
              result={t.bulk}
              status={t.bulkStatus}
              exports={exports}
            />
          )}
        </div>
      }
    >
      <Toast message={message} />
    </PanelLayout>
  );
}
