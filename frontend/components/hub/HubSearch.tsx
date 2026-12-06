"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { encodeMapHash } from "@/lib/search/map-url";
import { MAX_QUERY_LENGTH, parseQuery } from "@/lib/us/zip-input";

/** Where the hub search goes: the ZIP code map at a ZIP (#zip=) or a place (#q=). */
export function hubSearchTarget(
  text: string,
): { url: string } | { error: string } {
  const q = parseQuery(text);
  if (q.kind === "empty") return { error: "Type a ZIP code or a city." };
  // Digits must be a ZIP; any name goes to the map search (bare names too).
  if (q.kind === "error" && !/[a-z]/i.test(text)) return { error: q.message };
  const hash =
    q.kind === "zip"
      ? encodeMapHash({ zip: q.zip })
      : encodeMapHash({ q: text.trim() });
  return { url: `/zip-code-map/${hash}` };
}

/** Hub search box: opens the ZIP code map at that ZIP code or place. */
export function HubSearch() {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="hub-search"
      role="search"
      aria-label="Find a ZIP code or city"
      onSubmit={(e) => {
        e.preventDefault();
        const go = hubSearchTarget(text);
        if ("error" in go) setError(go.error);
        // Full page load: the map reads its hash when it starts.
        else window.location.assign(go.url);
      }}
    >
      <label className="cap" htmlFor="hub-q">
        Find a ZIP code or city
      </label>
      <div className="map-search">
        <input
          id="hub-q"
          type="text"
          className="input"
          value={text}
          placeholder="e.g. 77002 or Houston, TX"
          autoComplete="off"
          spellCheck={false}
          maxLength={MAX_QUERY_LENGTH}
          enterKeyHint="search"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "hub-q-err" : "hub-q-hint"}
          onChange={(e) => {
            setText(e.target.value);
            setError(null);
          }}
        />
        <button
          className="btn btn-brand"
          type="submit"
          aria-label="Find on the map"
        >
          <Icon name="search" size={18} />
        </button>
      </div>
      {error ? (
        <p className="field-err line-err" id="hub-q-err" role="alert">
          {error}
        </p>
      ) : (
        <p className="hint" id="hub-q-hint">
          Opens the ZIP code map at that place.
        </p>
      )}
    </form>
  );
}
