import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/Icon";

const TOOLS: readonly { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "ZIP radius tool", icon: "radius" },
  { href: "/zip-code-map/", label: "US ZIP code map", icon: "map" },
  { href: "/zip-code-distance/", label: "ZIP code distance", icon: "distance" },
  { href: "/county-by-zip-code/", label: "County by ZIP code", icon: "county" },
  { href: "/zip-codes/", label: "ZIP codes by state", icon: "state" },
];

/** Side card with the free tools (about and contact pages). */
export function ToolsAside() {
  return (
    <aside className="card aside-card" aria-labelledby="aside-tools">
      <h2 id="aside-tools">Free tools</h2>
      <ul>
        {TOOLS.map((t) => (
          <li key={t.href}>
            <Link prefetch={false} href={t.href}>
              <Icon name={t.icon} size={18} />
              {t.label}
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}
