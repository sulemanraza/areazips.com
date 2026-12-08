import { HubSearch } from "@/components/hub/HubSearch";
import { StateList, StateTiles } from "@/components/hub/HubSections";
import { AdSlot } from "@/components/ui/AdSlot";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { CityPills } from "@/components/ui/CityPills";
import { Cta } from "@/components/ui/Cta";
import { Faq } from "@/components/ui/Faq";
import { allStates, zipTypeCounts } from "@/lib/data/build-data";
import { andList, formatCount, plural } from "@/lib/search/totals";
import { PAGE_META, pageMetadata } from "@/lib/seo";
import { hubFaq } from "@/lib/us/hub-faq";
import { LAUNCH_STATE_CODES } from "@/lib/us/locations";

const meta = PAGE_META.hub;
export const metadata = pageMetadata(meta);

/** Hub: search → ZIP code map, live states + total (others as text), US tile map, city pills, FAQ (4), CTA. */
export default function ZipCodesHubPage() {
  const states = allStates();
  const live = zipTypeCounts(LAUNCH_STATE_CODES);
  const liveNames = LAUNCH_STATE_CODES.map(
    (c) => states.find((s) => s.code === c)?.name ?? c,
  );
  return (
    <>
      <Breadcrumbs
        crumbs={[
          { name: "Home", path: "/" },
          { name: "ZIP codes by state", path: meta.path },
        ]}
      />
      <section className="hero hero-sm">
        <div>
          <span className="badge">Maps · Full lists · Excel</span>
          <h1>
            ZIP codes by state: <em>maps and full lists</em>
          </h1>
          <p className="lead">
            Full ZIP code maps and lists for {plural(live.states, "state")} –{" "}
            {formatCount(live.zips)} ZIP codes in {andList(liveNames)}. A list
            of ZIP codes by state: pick a state to see every ZIP code on a map
            with its city, county and population, and download the list as
            Excel. More states are coming in batches.
          </p>
        </div>
        <div className="hero-meta">
          <HubSearch />
        </div>
      </section>
      <StateList states={states} />
      <StateTiles states={states} />
      <AdSlot index={1} />
      <section className="sec" aria-labelledby="hub-cities">
        <span className="eyebrow">Cities</span>
        <h2 id="hub-cities">Cities with a full ZIP code list</h2>
        <CityPills title="City ZIP code pages" />
      </section>
      <Faq
        id="faq"
        title="ZIP codes by state questions"
        items={hubFaq(states, LAUNCH_STATE_CODES)}
        withSchema
      />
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
