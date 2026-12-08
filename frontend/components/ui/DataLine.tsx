import Link from "next/link";
import { Icon } from "@/components/ui/Icon";

/**
 * "Data: HUD-USPS 2026 Q2 … · updated December 2026 · Data sources" under a
 * tool's intro, so people and AI answers see which data and how fresh. Text
 * comes from sources.json at build time (lib/data/build-data.ts).
 */
export function DataLine({
  sources,
  updated,
}: {
  sources: string;
  updated: string;
}) {
  return (
    <p className="data-line">
      <Icon name="updated" size={16} />
      <span>
        Data: {sources} · updated {updated} ·{" "}
        <Link prefetch={false} href="/data-sources/">
          Data sources
        </Link>
      </span>
    </p>
  );
}
