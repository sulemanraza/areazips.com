import { ADS_ENABLED } from "@/lib/site";

type Props = {
  /** Unique number on the page, for the landmark label ("Advertisement 1"). */
  index: number;
  /** "banner" = short slot under the tool; "content" = tall slot between sections. */
  size?: "banner" | "content";
};

/**
 * Fixed-height ad slot (no layout shift). Never place inside tool controls or
 * between results and export buttons. Hidden until ADS_ENABLED is turned on.
 */
export function AdSlot({ index, size = "content" }: Props) {
  if (!ADS_ENABLED) return null;
  return (
    <aside
      className={size === "banner" ? "ad is-banner" : "ad"}
      aria-label={`Advertisement ${index}`}
    >
      Advertisement
    </aside>
  );
}
