import type { ReactNode } from "react";
import { PageIntro } from "@/components/layout/PageIntro";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { ToolsAside } from "./ToolsAside";

type Props = {
  /** Breadcrumb name of this page (after Home). */
  crumb: string;
  /** This page's path (last breadcrumb item URL in the JSON-LD). */
  path: string;
  title: string;
  lead: string;
  /** In-page links shown as pills under the first paragraph. */
  toc?: readonly { id: string; label: string }[];
  /** Right column with links to the tools (about, contact). */
  aside?: boolean;
  /** Wider text column for tables (data sources). */
  wide?: boolean;
  children: ReactNode;
};

/** Text page frame (about, contact, data sources, privacy, terms): breadcrumb, H1, article. */
export function TextPage({
  crumb,
  path,
  title,
  lead,
  toc,
  aside,
  wide,
  children,
}: Props) {
  return (
    <>
      <Breadcrumbs
        crumbs={[
          { name: "Home", path: "/" },
          { name: crumb, path },
        ]}
      />
      <PageIntro title={title} lead={lead} />
      <div className={aside ? "page-side" : undefined}>
        <article className={wide ? "prose is-wide" : "prose"}>
          {toc ? (
            <nav aria-label="On this page">
              <ul className="toc">
                {toc.map((t) => (
                  <li key={t.id}>
                    <a href={`#${t.id}`}>{t.label}</a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
          {children}
        </article>
        {aside ? <ToolsAside /> : null}
      </div>
    </>
  );
}

/** "Last updated: December 7, 2026" from an ISO day. */
export function UpdatedOn({ day }: { day: string }) {
  const text = new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
  return (
    <p className="subtle">
      Last updated: <time dateTime={day}>{text}</time>
    </p>
  );
}
