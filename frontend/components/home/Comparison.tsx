/**
 * "AreaZips vs. typical free tools" table from the preview.
 * TODO(launch): NOT RENDERED. The competitor claims are not verified (CLAUDE.md §6).
 * Check each row against real competitor sites (with date), then render it in
 * app/page.tsx – or delete this file.
 */

import { MAX_CENTERS, MAX_RINGS } from "@/lib/site";

type Mark = "yes" | "no" | string;
type Row = [feature: string, us: Mark, toolA: Mark, toolB: Mark];

const ROWS: Row[] = [
  [`Up to ${MAX_RINGS} rings in one search`, "yes", "no", "no"],
  [`Up to ${MAX_CENTERS} center points`, "yes", "no", "no"],
  ["Center / any part / entire ZIP modes", "yes", "2 of 3", "no"],
  ["Paste a ZIP list for distances", "yes", "no", "no"],
  ["Remove single ZIPs from the map or list", "yes", "no", "no"],
  ["Excel (.xlsx) export preserving leading zeros", "yes", "no", "CSV only"],
  ["KML and GeoJSON export", "yes", "no", "no"],
  ["PO Box and unique ZIPs in their own tab", "yes", "no", "Count only"],
  ["Population totals", "yes", "yes", "no"],
];

function Cell({ mark }: { mark: Mark }) {
  if (mark === "yes")
    return (
      <span className="yes" role="img" aria-label="Yes">
        ✓
      </span>
    );
  if (mark === "no")
    return (
      <span className="no" role="img" aria-label="No">
        —
      </span>
    );
  return <span className="part">{mark}</span>;
}

/** Comparison table – see the TODO above before using it. */
export function Comparison() {
  return (
    <section className="sec" aria-labelledby="cmp-title">
      <span className="eyebrow">Comparison</span>
      <h2 id="cmp-title">AreaZips vs. typical free tools</h2>
      <div className="card cmp">
        <table>
          <thead>
            <tr>
              <th scope="col">Feature</th>
              <th scope="col" className="us">
                AreaZips
              </th>
              <th scope="col">Typical tool A</th>
              <th scope="col">Typical tool B</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([feature, ...marks]) => (
              <tr key={feature}>
                <td>{feature}</td>
                {marks.map((m, i) => (
                  <td key={i} className={i === 0 ? "us" : undefined}>
                    <Cell mark={m} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
