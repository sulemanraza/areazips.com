import Link from "next/link";
import { JsonLd } from "@/components/ui/JsonLd";
import { breadcrumbJsonLd, type Crumb } from "@/lib/json-ld";

/**
 * Visible breadcrumb trail + matching BreadcrumbList JSON-LD.
 * Pass the full trail starting with Home; the last crumb is the current page.
 * A crumb without a path is shown as plain text (e.g. a state with no page yet).
 */
export function Breadcrumbs({ crumbs }: { crumbs: readonly Crumb[] }) {
  const last = crumbs.length - 1;
  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb">
        <ol>
          {crumbs.map((crumb, i) => (
            <li
              key={`${crumb.name}-${i}`}
              aria-current={i === last ? "page" : undefined}
            >
              {crumb.path && i !== last ? (
                <Link prefetch={false} href={crumb.path}>
                  {crumb.name}
                </Link>
              ) : (
                crumb.name
              )}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
    </>
  );
}
