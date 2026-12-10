"use client";

import { NameChoiceList } from "@/components/ui/ChoiceList";
import type { NameChoices } from "@/lib/search/map-search";
import { HelpLine } from "@/components/ui/HelpLine";
import { Icon, type IconName } from "@/components/ui/Icon";
import type { ColorMode } from "@/lib/map/choropleth";
import type { MapOptions } from "./useMapScene";

const COLOR_OPTIONS: { value: ColorMode; label: string; icon: IconName }[] = [
  { value: "plain", label: "Plain", icon: "map" },
  { value: "population", label: "Population", icon: "population" },
  { value: "land", label: "Land area", icon: "land-area" },
  { value: "county", label: "County", icon: "county" },
];

type Props = {
  query: string;
  onQuery: (text: string) => void;
  onSearch: () => void;
  /** Search this text now ("Did you mean" pick). */
  onPick: (text: string) => void;
  error: string | null;
  /** "Did you mean" list (a bare name in several states). */
  choices: NameChoices | null;
  busy: boolean;
  /** Lowercase code of the state on screen, or null. */
  state: string | null;
  onState: (code: string | null) => void;
  /** [code, name] of every state, A–Z by name. */
  stateOptions: readonly [string, string][];
  opts: MapOptions;
  onOpts: (opts: MapOptions) => void;
};

/** Left panel of the ZIP code map: search, state, colors and what to show. */
export function MapToolPanel(p: Props) {
  const errId = "map-search-err";
  return (
    <div className="panel">
      <form
        role="search"
        aria-label="Find on the map"
        onSubmit={(e) => {
          e.preventDefault();
          p.onSearch();
        }}
      >
        <label className="cap" htmlFor="map-search">
          Find on the map
        </label>
        <div className="map-search">
          <input
            id="map-search"
            type="text"
            className="input"
            placeholder="ZIP, city or county"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            maxLength={80}
            value={p.query}
            aria-invalid={p.error ? true : undefined}
            aria-describedby={
              [p.error ? errId : null, p.choices ? "map-search-choices" : null]
                .filter(Boolean)
                .join(" ") || undefined
            }
            onChange={(e) => p.onQuery(e.target.value)}
          />
          <button
            type="submit"
            className="btn btn-brand"
            aria-label="Search"
            aria-busy={p.busy}
          >
            <Icon name="search" size={16} />
          </button>
        </div>
        {p.error ? (
          <p className="err map-err" id={errId} role="alert">
            {p.error}
          </p>
        ) : null}
        <NameChoiceList
          forId="map-search"
          choices={p.choices}
          onPick={(label) => p.onPick(label)}
        />
        <HelpLine
          className="hint map-hint"
          label="Examples"
          text="Try 77002, Pasadena, TX or Fort Bend County."
        />
      </form>
      <div>
        <label className="cap" htmlFor="map-state">
          State
        </label>
        <select
          id="map-state"
          className="input"
          value={p.state ?? ""}
          onChange={(e) => p.onState(e.target.value || null)}
        >
          <option value="">All states (outline)</option>
          {p.stateOptions.map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
      </div>
      <fieldset className="fs">
        <legend className="cap">Color the map by</legend>
        <div className="colorby">
          {COLOR_OPTIONS.map((o) => (
            <label key={o.value} className="colorby-opt">
              <input
                type="radio"
                name="map-color"
                value={o.value}
                checked={p.opts.color === o.value}
                onChange={() => p.onOpts({ ...p.opts, color: o.value })}
              />
              <span className="colorby-box">
                <Icon name={o.icon} size={18} />
                {o.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="fs">
        <legend className="cap">Show</legend>
        <div className="map-toggles">
          <label>
            <input
              type="checkbox"
              checked={p.opts.labels}
              onChange={(e) =>
                p.onOpts({ ...p.opts, labels: e.target.checked })
              }
            />
            ZIP code labels
          </label>
          <label>
            <input
              type="checkbox"
              checked={p.opts.po}
              onChange={(e) => p.onOpts({ ...p.opts, po: e.target.checked })}
            />
            PO Box and unique ZIPs
          </label>
        </div>
      </fieldset>
      <HelpLine
        className="panel-foot"
        label="How to use the map"
        text="Drag to move, scroll or pinch to zoom, Esc to clear. Labels show when zoomed in."
      />
    </div>
  );
}
