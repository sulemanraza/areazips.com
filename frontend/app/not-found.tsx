import type { Metadata } from "next";
import Link from "next/link";
import { HubSearch } from "@/components/hub/HubSearch";
import { PageIntro } from "@/components/layout/PageIntro";
import { FOOTER_TOOLS } from "@/lib/site";
import { getLaunchStates, statePath } from "@/lib/us/locations";

export const metadata: Metadata = {
  title: { absolute: "Page not found | AreaZips" },
  robots: { index: false, follow: true },
};

/** 404: short message, a ZIP / city search (→ ZIP code map), the tools and the states. */
export default function NotFound() {
  return (
    <>
      <PageIntro
        title="Page not found"
        lead="This page does not exist or has moved. Search for a ZIP code or city, or pick a tool or a state below."
      />
      <div className="nf-search">
        <HubSearch />
      </div>
      <div className="nf-links">
        <section aria-labelledby="nf-tools">
          <h2 id="nf-tools">Tools</h2>
          <ul className="nf-list">
            {FOOTER_TOOLS.map((link) => (
              <li key={link.href}>
                <Link prefetch={false} className="btn" href={link.href}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="nf-states">
          <h2 id="nf-states">ZIP codes by state</h2>
          <ul className="nf-list">
            <li>
              <Link prefetch={false} className="btn" href="/zip-codes/">
                All states
              </Link>
            </li>
            {getLaunchStates().map((state) => (
              <li key={state.code}>
                <Link
                  prefetch={false}
                  className="btn"
                  href={statePath(state.code)}
                >
                  {state.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
