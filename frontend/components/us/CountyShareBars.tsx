import { HelpLine } from "@/components/ui/HelpLine";
import { HelpTip } from "@/components/ui/HelpTip";
import type { CountyShare, CountySplit } from "@/lib/data/loaders";
import { formatShare } from "@/lib/us/county-shares";

/**
 * US only: a ZIP's county shares from two different sources, shown as two
 * separate lists that are never mixed – HUD-USPS address shares and Census
 * 2020 land shares (CLAUDE.md §3c: US-only UI lives in components/us/).
 */

type BarListProps = {
  id: string;
  title: string;
  source: string;
  shares: readonly CountyShare[];
  /** Bar color class: "hud" (brand) or "land" (indigo). */
  kind: "hud" | "land";
  /** Always-visible "?" text: what this share measures vs. the other one. */
  tip: string;
};

/**
 * One share bar, the same for HUD and Census: track and fill are rounded
 * rects in real pixels (no stretched viewBox), so both ends stay round at any
 * width; the fill grows from 0 (CSS, see .share-fill). No inline styles.
 */
function ShareBar({ share, kind }: { share: number; kind: "hud" | "land" }) {
  // At least the round end itself, so a tiny share still shows as a dot.
  const pct = Math.max(1.5, share * 100).toFixed(2);
  return (
    <svg
      className={`share-bar ${kind}`}
      width="100%"
      height="8"
      aria-hidden="true"
      focusable="false"
    >
      <rect className="share-track" width="100%" height="8" rx="4" />
      <rect className="share-fill" width={`${pct}%`} height="8" rx="4" />
    </svg>
  );
}

/** One labelled list of county bars. */
function BarList({ id, title, source, shares, kind, tip }: BarListProps) {
  return (
    <div className="shares" data-kind={kind}>
      <h3 className="shares-title" id={id} title={`${title} – ${source}`}>
        {title}
        <HelpTip label={`What “${title}” means`} always>
          {tip}
        </HelpTip>{" "}
        <span>{source}</span>
      </h3>
      <ul className="share-list" aria-labelledby={id}>
        {shares.map((c) => (
          <li key={c.fips} data-fips={c.fips} data-share={c.share.toFixed(4)}>
            <span className="share-name">{c.name}</span>
            <b className="share-pct">{formatShare(c.share)}</b>
            <ShareBar share={c.share} kind={kind} />
          </li>
        ))}
      </ul>
    </div>
  );
}

type Props = {
  zip: string;
  isPo: boolean;
  /** Shares of the ZIP (null = not in the HUD / Census files). */
  split: CountySplit | null;
  /** HUD file quarter, e.g. "2026 Q2". */
  hudVersion: string;
  /** State data note (Connecticut planning regions), or null. */
  note: string | null;
};

/** Address shares (HUD) and land shares (Census) of one ZIP, with sources and the CT note. */
export function CountyShareBars({ zip, isPo, split, hudVersion, note }: Props) {
  const hud = split?.hud ?? [];
  const land = split?.land ?? [];
  return (
    // data-many: only a ZIP in 4+ counties may scroll here (smart height).
    <div
      className="share-box"
      data-many={Math.max(hud.length, land.length) >= 4 ? "" : undefined}
    >
      {hud.length ? (
        <BarList
          id="hud-shares"
          title="Share of addresses by county"
          source={`HUD-USPS ZIP–County crosswalk, ${hudVersion}`}
          shares={hud}
          kind="hud"
          tip={`Address share: how many of the ZIP’s mail addresses are in each county (HUD-USPS ZIP–County file, ${hudVersion}). The land share measures something else – land area (Census 2020) – so the two can differ.`}
        />
      ) : (
        <p className="note-box" data-note="no-hud">
          ZIP {zip} is not in the HUD-USPS ZIP–County file ({hudVersion}), so
          there is no address share. The county shown is from the ZIP’s
          location.
        </p>
      )}
      {land.length ? (
        <BarList
          id="land-shares"
          title="Share of land by county"
          source="Census 2020 ZCTA–county relationship file"
          shares={land}
          kind="land"
          tip="Land share: how much of the ZIP’s land area is in each county (Census 2020). The address share counts mail addresses (HUD-USPS file) instead, so a county with much land but few homes gets a bigger land share."
        />
      ) : (
        <p className="note-box" data-note="no-land">
          {isPo
            ? `ZIP ${zip} is a PO Box / unique ZIP. It has no land area, so there is no land share.`
            : `ZIP ${zip} has no Census 2020 land share.`}
        </p>
      )}
      {note ? (
        <HelpLine
          className="note-box ct-note"
          label="State data note"
          text={note}
        />
      ) : null}
    </div>
  );
}
