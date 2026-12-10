"use client";

import { ChoiceList } from "@/components/ui/ChoiceList";
import { HelpLine } from "@/components/ui/HelpLine";
import { MAX_QUERY_LENGTH } from "@/lib/us/zip-input";
import { NumberedTextarea } from "@/components/ui/NumberedTextarea";
import { Icon } from "@/components/ui/Icon";
import { Tabs, tabPanelProps } from "@/components/ui/Tabs";
import { formatCount } from "@/lib/search/totals";
import { BULK_LIMIT } from "@/lib/site";
import type { CountyMode, CountyTool } from "./useCountyTool";

const MODES = [
  { id: "single" as const, label: "One ZIP code" },
  { id: "bulk" as const, label: "Bulk list" },
];

/** Pieces in the bulk box (any separator), for the counter under it. */
function countPieces(text: string): number {
  return text.split(/[\s,;]+/).filter(Boolean).length;
}

/** Left panel: "One ZIP code" / "Bulk list" tabs with their forms. */
export function CountyPanel({ t }: { t: CountyTool }) {
  const pieces = countPieces(t.bulkText);
  return (
    <div className="panel">
      <Tabs
        items={MODES}
        selected={t.mode}
        onSelect={(m: CountyMode) => t.setMode(m)}
        idPrefix="cmode"
        label="County lookup mode"
        className="segs seg-tabs"
      />
      <div {...tabPanelProps("cmode", "single")} hidden={t.mode !== "single"}>
        <form
          className="pane-form"
          aria-label="One ZIP code"
          onSubmit={(e) => {
            e.preventDefault();
            void t.lookup();
          }}
        >
          <div className="field">
            <label className="cap" htmlFor="county-zip">
              ZIP code
            </label>
            <div className="map-search">
              <input
                id="county-zip"
                type="text"
                className="input"
                value={t.zipText}
                autoComplete="off"
                spellCheck={false}
                maxLength={MAX_QUERY_LENGTH}
                inputMode="numeric"
                enterKeyHint="search"
                aria-invalid={t.error ? true : undefined}
                aria-describedby={[
                  t.error ? "county-zip-err" : "county-hint",
                  t.choices ? "county-zip-choices" : null,
                ]
                  .filter(Boolean)
                  .join(" ")}
                onChange={(e) => t.setZipText(e.target.value)}
              />
              <button
                type="submit"
                className="btn btn-brand"
                aria-busy={t.status === "loading"}
              >
                <Icon name="search" size={16} />
                Find county
              </button>
            </div>
            {t.error ? (
              <p className="err field-err" id="county-zip-err" role="alert">
                {t.error}
              </p>
            ) : null}
            {t.choices ? (
              <ChoiceList
                forId="county-zip"
                title={t.choices.title}
                items={t.choices.items}
                more={t.choices.more}
                onPick={(label) => void t.pick(label)}
              />
            ) : null}
          </div>
          <HelpLine
            id="county-hint"
            label="Examples"
            text="Try 77083 or 77546 – both cross a county line."
          />
        </form>
      </div>
      <div {...tabPanelProps("cmode", "bulk")} hidden={t.mode !== "bulk"}>
        <form
          className="pane-form"
          aria-label="Bulk county lookup"
          onSubmit={(e) => {
            e.preventDefault();
            void t.lookupBulk();
          }}
        >
          <div className="field">
            <label className="cap" htmlFor="county-bulk">
              ZIP codes (any separator)
            </label>
            <NumberedTextarea
              id="county-bulk"
              className="input"
              rows={9}
              spellCheck={false}
              value={t.bulkText}
              aria-describedby="county-bulk-hint"
              onChange={(e) => t.setBulkText(e.target.value)}
            />
            <p className="hint" id="county-bulk-hint">
              {formatCount(pieces)} of {formatCount(BULK_LIMIT)} ZIP codes. One
              per line, or separated by commas or spaces.
            </p>
          </div>
          <button
            type="submit"
            className="btn btn-brand wide"
            aria-busy={t.bulkStatus === "loading"}
          >
            <Icon name="table" size={16} />
            Look up all
          </button>
        </form>
      </div>
      <HelpLine
        className="panel-foot"
        label="About the shares"
        text="Address shares: HUD-USPS ZIP–County file. Land shares: Census 2020. They measure different things and are shown separately."
      />
    </div>
  );
}
