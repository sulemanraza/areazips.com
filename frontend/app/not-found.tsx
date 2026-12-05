import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "@/components/layout/PageIntro";
import { getLaunchStates, statePath } from "@/lib/us/locations";
import { FOOTER_TOOLS } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: "Page not found | AreaZips" },
  robots: { index: false, follow: true },
};

// Step 5 adds a ZIP / city search box here.
export default function NotFound() {
  return (
    <>
      <PageIntro
        title="Page not found"
        lead="This page does not exist or has moved. Try one of the tools or a state below."
      />
      <div className="grid gap-8 sm:grid-cols-2">
        <section aria-labelledby="nf-tools">
          <h2 id="nf-tools">Tools</h2>
          <ul className="flex flex-wrap gap-2">
            {FOOTER_TOOLS.map((link) => (
              <li key={link.href}>
                <Link className="btn" href={link.href}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="nf-states">
          <h2 id="nf-states">ZIP codes by state</h2>
          <ul className="flex flex-wrap gap-2">
            {getLaunchStates().map((state) => (
              <li key={state.code}>
                <Link className="btn" href={statePath(state.code)}>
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
