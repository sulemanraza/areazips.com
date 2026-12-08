import Link from "next/link";
import { TextPage } from "@/components/text/TextPage";
import { JsonLd } from "@/components/ui/JsonLd";
import { totalZipCount } from "@/lib/data/build-data";
import { aboutJsonLd } from "@/lib/json-ld";
import { formatCount } from "@/lib/search/totals";
import { PAGE_META, pageMetadata } from "@/lib/seo";
import { FOOTER_DISCLAIMER, FOUNDER } from "@/lib/site";

export const metadata = pageMetadata(PAGE_META.about);
const { path } = PAGE_META.about;
/** The H1, also the AboutPage name in JSON-LD. */
const TITLE = "About AreaZips";

/** About: why AreaZips exists, what it cares about, who builds it (preview 09). */
export default function AboutPage() {
  return (
    <TextPage
      crumb="About"
      path={path}
      title={TITLE}
      lead="Free, fast and honest ZIP code tools for small businesses and everyone else."
      aside
    >
      <JsonLd data={aboutJsonLd(path, TITLE)} />
      <p className="lead2">
        AreaZips is a free set of US ZIP code tools: a radius search, a ZIP code
        map, distance and county lookups, and maps and lists for states and
        cities – {formatCount(totalZipCount())} ZIP codes in the 50 states and
        DC.
      </p>

      <h2>Why AreaZips exists</h2>
      <p>
        Small businesses need ZIP code lists all the time – for delivery zones,
        local ads, mailings and sales territories. We wanted one fast page that
        does the job well, shows the result on a map, and lets you take it with
        you as Excel, CSV, KML or a list for ad tools.
      </p>

      <h2>What makes it different</h2>
      <ul>
        <li>
          <strong>No account.</strong> Every tool works without signing up, and
          you can download every result you see.
        </li>
        <li>
          <strong>Runs in your browser.</strong> Searches happen on your device,
          so results are quick and we do not store what you look up.
        </li>
        <li>
          <strong>Excel that keeps the leading zero.</strong> ZIP codes are
          saved as text, so 02108 stays 02108.
        </li>
        <li>
          <strong>Fast on a phone.</strong> Pages load small; the street map and
          big files load only when you ask for them.
        </li>
      </ul>

      <h2>Data honesty</h2>
      <p>
        Every number comes from a public source – the US Census Bureau, HUD and
        GeoNames – and we say which one, with its version and date, on{" "}
        <Link prefetch={false} href="/data-sources/">
          Data sources
        </Link>
        . ZIP code shapes are Census ZCTAs, not USPS delivery areas, and
        distances are straight lines; we say so next to the tools. When we do
        not have enough data for a page, we keep it out of search results
        instead of filling it with guesses.
      </p>

      <h2>Who is behind AreaZips</h2>
      <p>
        Built and maintained by{" "}
        <a href={FOUNDER.url} rel="me noopener">
          {FOUNDER.name}
        </a>
        , founder and developer.
      </p>
      <p>
        {FOOTER_DISCLAIMER} It is an independent tool and is not endorsed by the
        USPS.
      </p>

      <h2>Get in touch</h2>
      <p>
        Found a mistake, or want a feature?{" "}
        <Link prefetch={false} href="/contact/">
          Contact us
        </Link>
        . We read every message.
      </p>
    </TextPage>
  );
}
