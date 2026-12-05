import Link from "next/link";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Cta } from "@/components/layout/Cta";
import { PageIntro } from "@/components/layout/PageIntro";
import { getLaunchStates, statePath } from "@/lib/locations";
import { PAGE_META, pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata(PAGE_META.hub);

// Step 4 adds the search box, US tile map, A–Z list, city pills and FAQ.
export default function ZipCodesHubPage() {
  return (
    <>
      <Breadcrumbs
        crumbs={[{ name: "Home", path: "/" }, { name: "ZIP codes by state" }]}
      />
      <PageIntro
        title="ZIP codes by state: "
        highlight="maps and full lists"
        lead="Pick a state to see every ZIP code on a map with its city, county and population, and download the list as Excel. We are adding states in batches; the first five are ready."
      />
      <ul className="flex flex-wrap gap-2">
        {getLaunchStates().map((state) => (
          <li key={state.code}>
            <Link className="btn" href={statePath(state.code)}>
              {state.name}
            </Link>
          </li>
        ))}
      </ul>
      <Cta
        id="cta"
        title="Looking for ZIPs around one place?"
        highlight="Draw a radius."
        href="/#tool"
        label="Open the radius tool"
      />
    </>
  );
}
