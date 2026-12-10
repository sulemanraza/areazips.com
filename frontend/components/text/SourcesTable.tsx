import { Fragment } from "react";
import type { DataSource } from "@/lib/data/build-data";

/** "Dec 5, 2026" from "2026-12-05". */
function shortDay(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

const COLUMNS = [
  "Source",
  "What we use it for",
  "Licence",
  "Version",
  "Downloaded",
  "Link",
];

/**
 * Every data source from data/{cc}/sources.json. On phones each row becomes a
 * small card (styles/pages-text.css reads the data-label of each cell).
 */
export function SourcesTable({ sources }: { sources: readonly DataSource[] }) {
  return (
    <div className="card dtable-wrap">
      <table className="dtable is-text">
        <caption className="sr-only">
          Data sources with what we use them for, licence, version, download
          date and link
        </caption>
        <thead>
          <tr>
            {COLUMNS.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sources.map((s) => (
            <tr key={s.id} data-source={s.id}>
              <th scope="row" data-label={COLUMNS[0]}>
                {s.name}
                <span className="src-pub">{s.publisher}</span>
              </th>
              <td data-label={COLUMNS[1]}>{s.used_for}</td>
              <td data-label={COLUMNS[2]}>
                {s.licence_url ? (
                  <a href={s.licence_url} rel="noopener">
                    {s.licence}
                  </a>
                ) : (
                  s.licence
                )}
              </td>
              <td data-label={COLUMNS[3]}>{s.version ?? "–"}</td>
              <td data-label={COLUMNS[4]}>
                <time dateTime={s.downloaded_at}>
                  {shortDay(s.downloaded_at)}
                </time>
              </td>
              <td data-label={COLUMNS[5]}>
                <a href={s.url} rel="noopener">
                  <HostName host={new URL(s.url).host} />
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * "download.geonames.org" may wrap after its dots only (never inside a word),
 * so the table fits a 1024 px screen without scrolling sideways (GUI audit #6).
 */
function HostName({ host }: { host: string }) {
  return host.split(".").map((part, i, all) => (
    <Fragment key={i}>
      {part}
      {i < all.length - 1 ? (
        <>
          .<wbr />
        </>
      ) : null}
    </Fragment>
  ));
}
