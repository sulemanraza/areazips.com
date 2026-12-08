import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { TOOL_NOTE } from "@/lib/site";

/**
 * The one short line under every tool (SR 2026-12-07): what the map shapes
 * are, and where the full credits are. Full credits and licences only on
 * /data-sources/; the street map shows its own map attribution.
 */
export function ToolNote() {
  return (
    <p className="dnote" data-tool-note="">
      <Icon name="info" size={16} />
      <span>
        {TOOL_NOTE} ·{" "}
        <Link prefetch={false} href="/data-sources/">
          Data sources
        </Link>
      </span>
    </p>
  );
}
