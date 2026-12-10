"use client";

import { NameChoiceList } from "@/components/ui/ChoiceList";
import { HelpLine } from "@/components/ui/HelpLine";
import { NumberedTextarea } from "@/components/ui/NumberedTextarea";
import { Icon } from "@/components/ui/Icon";
import { Segmented, type SegmentedOption } from "@/components/ui/Segmented";
import { Tabs, tabPanelProps } from "@/components/ui/Tabs";
import type { Unit } from "@/lib/search/geo";
import { BULK_LIMIT } from "@/lib/site";
import { formatCount } from "@/lib/search/totals";
import type { DistanceMode, DistanceTool } from "./useDistanceTool";

const MODES = [
  { id: "single" as const, label: "Two ZIP codes" },
  { id: "bulk" as const, label: "Bulk list" },
];
const UNITS: SegmentedOption<Unit>[] = [
  { value: "mi", label: "Miles" },
  { value: "km", label: "Kilometers" },
];

/** A labelled text field with its own error line (UX-RULES §1). */
function Field(p: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  error: string | null;
  /** Id of a "Did you mean" list below the pair that belongs to this field. */
  choicesId?: string | null;
  placeholder?: string;
  numeric?: boolean;
}) {
  const err = `${p.id}-err`;
  const describedBy =
    [p.error ? err : null, p.choicesId].filter(Boolean).join(" ") || undefined;
  return (
    <div className="field">
      <label className="cap" htmlFor={p.id}>
        {p.label}
      </label>
      <input
        id={p.id}
        type="text"
        className="input"
        value={p.value}
        placeholder={p.placeholder}
        autoComplete="off"
        spellCheck={false}
        maxLength={80}
        inputMode={p.numeric ? "numeric" : undefined}
        enterKeyHint="go"
        aria-invalid={p.error ? true : undefined}
        aria-describedby={describedBy}
        onChange={(e) => p.onChange(e.target.value)}
      />
      {p.error ? (
        <p className="err field-err" id={err} role="alert">
          {p.error}
        </p>
      ) : null}
    </div>
  );
}

type Props = { t: DistanceTool; unit: Unit; onUnit: (u: Unit) => void };

/** Left panel: "Two ZIP codes" / "Bulk list" tabs with their forms. */
export function DistancePanel({ t, unit, onUnit }: Props) {
  const lines = t.bulkText.split(/\r?\n/).filter((l) => l.trim()).length;
  return (
    <div className="panel">
      <Tabs
        items={MODES}
        selected={t.mode}
        onSelect={(m: DistanceMode) => t.setMode(m)}
        idPrefix="dmode"
        label="Distance mode"
        className="segs seg-tabs"
      />
      <div {...tabPanelProps("dmode", "single")} hidden={t.mode !== "single"}>
        <form
          className="pane-form"
          aria-label="Two ZIP codes"
          onSubmit={(e) => {
            e.preventDefault();
            void t.calc();
          }}
        >
          <div className="pair">
            <Field
              id="from"
              label="From"
              value={t.fromText}
              onChange={t.setFrom}
              error={t.errors.from}
              choicesId={t.choices.from ? "from-choices" : null}
              placeholder="ZIP or city"
            />
            <button
              type="button"
              className="btn swap"
              aria-label="Swap the two places"
              onClick={() => void t.swap()}
            >
              <Icon name="move" size={16} />
            </button>
            <Field
              id="to"
              label="To"
              value={t.toText}
              onChange={t.setTo}
              error={t.errors.to}
              choicesId={t.choices.to ? "to-choices" : null}
              placeholder="ZIP or city"
            />
          </div>
          {/* A bare name in several states: pick one (GUI audit A). */}
          <NameChoiceList
            forId="from"
            choices={t.choices.from}
            onPick={(label) => void t.pick("from", label)}
          />
          <NameChoiceList
            forId="to"
            choices={t.choices.to}
            onPick={(label) => void t.pick("to", label)}
          />
          <fieldset className="fs">
            <legend className="cap">Units</legend>
            <Segmented
              name="dunit"
              options={UNITS}
              value={unit}
              onChange={onUnit}
            />
          </fieldset>
          <button
            type="submit"
            className="btn btn-brand wide"
            aria-busy={t.singleStatus === "loading"}
          >
            <Icon name="distance" size={16} />
            Find distance
          </button>
          <HelpLine
            label="Examples"
            text="You can also type a city, like “Pearland, TX”."
          />
        </form>
      </div>
      <div {...tabPanelProps("dmode", "bulk")} hidden={t.mode !== "bulk"}>
        <form
          className="pane-form"
          aria-label="Bulk distance list"
          onSubmit={(e) => {
            e.preventDefault();
            void t.calcBulk();
          }}
        >
          <div className="field">
            <label className="cap" htmlFor="bulk-lines">
              One pair per line
            </label>
            <NumberedTextarea
              id="bulk-lines"
              className="input"
              rows={9}
              spellCheck={false}
              value={t.bulkText}
              aria-describedby="bulk-hint"
              onChange={(e) => t.setBulkText(e.target.value)}
            />
            <p className="hint" id="bulk-hint">
              {formatCount(lines)} of {formatCount(BULK_LIMIT)} lines. “77002,
              10001” or “77002 10001”; a line with one ZIP uses the “From” ZIP
              below.
            </p>
          </div>
          <Field
            id="bulk-from"
            label="From ZIP for single lines"
            value={t.bulkFrom}
            onChange={t.setBulkFrom}
            error={t.bulkFromError}
            numeric
          />
          <button
            type="submit"
            className="btn btn-brand wide"
            aria-busy={t.bulkStatus === "loading"}
          >
            <Icon name="table" size={16} />
            Calculate all
          </button>
        </form>
      </div>
      <HelpLine
        className="panel-foot"
        label="About the distance"
        text="Straight-line distance between ZIP code locations – not driving distance."
      />
    </div>
  );
}
