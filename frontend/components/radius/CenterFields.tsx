"use client";

import type { Dispatch } from "react";
import { NameChoiceList } from "@/components/ui/ChoiceList";
import { HelpTip } from "@/components/ui/HelpTip";
import { Icon } from "@/components/ui/Icon";
import { MAX_CENTERS } from "@/lib/site";
import { MAX_QUERY_LENGTH } from "@/lib/us/zip-input";
import type { CenterField, ToolAction } from "@/lib/search/tool-state";

const CENTER_HINT =
  "Type a ZIP or “City, ST” and press Enter. Or use the crosshair and click the map.";

type Props = {
  centers: readonly CenterField[];
  dispatch: Dispatch<ToolAction>;
  onMyLocation: () => void;
};

/** Center inputs (ZIP, "City, ST" or a point), up to MAX_CENTERS, with errors under each field. */
export function CenterFields({ centers, dispatch, onMyLocation }: Props) {
  const multi = centers.length > 1;
  return (
    <fieldset className="fs centers-fs">
      <legend className="cap">
        Center point{" "}
        <HelpTip label="About the center point">{CENTER_HINT}</HelpTip>
      </legend>
      {/* Smart height: with 2+ centers this list scrolls inside (radius.css). */}
      <div className="center-list" data-multi={multi ? "" : undefined}>
        {centers.map((c, i) => {
          const inputId = `center-${c.id}`;
          const errId = `center-${c.id}-err`;
          return (
            <div key={c.id} className="center-field">
              <div className="row center-row">
                <span
                  className={multi ? `cdot k${i}` : "cdot brand"}
                  aria-hidden="true"
                />
                <label className="sr-only" htmlFor={inputId}>
                  Center {i + 1}: ZIP code or city
                </label>
                <input
                  id={inputId}
                  className="input"
                  type="text"
                  value={c.query}
                  placeholder="ZIP or city, e.g. 77002"
                  autoComplete="off"
                  spellCheck={false}
                  enterKeyHint="search"
                  maxLength={MAX_QUERY_LENGTH}
                  aria-invalid={c.error ? true : undefined}
                  aria-describedby={
                    [
                      c.error ? errId : null,
                      c.choices ? `${inputId}-choices` : null,
                    ]
                      .filter(Boolean)
                      .join(" ") || undefined
                  }
                  onChange={(e) =>
                    dispatch({
                      type: "setQuery",
                      id: c.id,
                      query: e.target.value,
                    })
                  }
                  onBlur={() => dispatch({ type: "commit", id: c.id })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      dispatch({ type: "commit", id: c.id });
                    }
                  }}
                />
                {multi ? (
                  <button
                    type="button"
                    className="icon-btn rm-btn"
                    aria-label={`Remove center ${i + 1}`}
                    onClick={() => dispatch({ type: "removeCenter", id: c.id })}
                  >
                    <Icon name="close" size={16} />
                  </button>
                ) : null}
              </div>
              {c.error ? (
                <p className="err" id={errId} role="alert">
                  {c.error}
                </p>
              ) : null}
              <NameChoiceList
                forId={inputId}
                choices={c.choices}
                onPick={(label) => {
                  dispatch({ type: "setQuery", id: c.id, query: label });
                  dispatch({ type: "commit", id: c.id });
                }}
              />
            </div>
          );
        })}
      </div>
      <p className="hint help-full">{CENTER_HINT}</p>
      <div className="row">
        <button
          type="button"
          className="btn sm grow"
          disabled={centers.length >= MAX_CENTERS}
          onClick={() => dispatch({ type: "addCenter" })}
        >
          <Icon name="add" size={16} />
          {/* Narrow panel (1024–1180 px): "Add center (1/10)" (radius.css). */}
          <span>
            Add <span className="add-word">another </span>center (
            {centers.length}/{MAX_CENTERS})
          </span>
        </button>
        <button
          type="button"
          className="btn sm"
          aria-label="Use my location"
          title="Use my location"
          onClick={onMyLocation}
        >
          <Icon name="my-location" size={16} />
        </button>
      </div>
    </fieldset>
  );
}
