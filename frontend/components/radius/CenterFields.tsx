"use client";

import type { Dispatch } from "react";
import { Icon } from "@/components/Icon";
import { MAX_CENTERS } from "@/lib/site";
import type { CenterField, ToolAction } from "@/lib/tool-state";

type Props = {
  centers: readonly CenterField[];
  dispatch: Dispatch<ToolAction>;
  /** Look up the field (Enter / leaving the field). */
  onCommit: (id: number, query: string) => void;
  onMyLocation: () => void;
};

/** Center inputs (ZIP, "City, ST" or a point), up to MAX_CENTERS, with errors under each field. */
export function CenterFields({
  centers,
  dispatch,
  onCommit,
  onMyLocation,
}: Props) {
  const multi = centers.length > 1;
  return (
    <fieldset className="fs">
      <legend className="cap">Center point</legend>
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
                maxLength={80}
                aria-invalid={c.error ? true : undefined}
                aria-describedby={c.error ? errId : undefined}
                onChange={(e) =>
                  dispatch({
                    type: "setQuery",
                    id: c.id,
                    query: e.target.value,
                  })
                }
                onBlur={(e) => onCommit(c.id, e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    onCommit(c.id, e.currentTarget.value);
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
          </div>
        );
      })}
      <p className="hint">
        Type a ZIP or “City, ST” and press Enter. Or use the crosshair and click
        the map.
      </p>
      <div className="row">
        <button
          type="button"
          className="btn sm grow"
          disabled={centers.length >= MAX_CENTERS}
          onClick={() => dispatch({ type: "addCenter" })}
        >
          <Icon name="add" size={16} />
          <span>
            Add another center ({centers.length}/{MAX_CENTERS})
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
