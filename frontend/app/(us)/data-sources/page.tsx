import Link from "next/link";
import { CopyLine } from "@/components/text/CopyLine";
import { DataRules } from "@/components/text/DataRules";
import { SourcesTable } from "@/components/text/SourcesTable";
import { TextPage } from "@/components/text/TextPage";
import {
  acsLabel,
  dataUpdated,
  sourcesFile,
  sourceVersion,
  totalZipCount,
} from "@/lib/data/build-data";
import { formatCount } from "@/lib/search/totals";
import { PAGE_META, pageMetadata } from "@/lib/seo";
import { CREDIT_LINE, FOUNDER } from "@/lib/site";

export const metadata = pageMetadata(PAGE_META.dataSources);

const TOC = [
  { id: "sources", label: "Sources" },
  { id: "rules", label: "Rules we use" },
  { id: "names", label: "Names we use" },
  { id: "limits", label: "Limits" },
  { id: "credits", label: "Map, software, fonts" },
  { id: "credit", label: "How to credit" },
] as const;

/** The only page with full credits and licences (CLAUDE.md §6, SR 2026-12-07). */
export default function DataSourcesPage() {
  const data = sourcesFile();
  return (
    <TextPage
      crumb="Data sources"
      path={PAGE_META.dataSources.path}
      title="Data sources"
      lead={`AreaZips covers ${formatCount(totalZipCount())} US ZIP codes with data from the US Census Bureau (2020 ZCTAs, ${acsLabel()}), HUD (ZIP–county file ${sourceVersion("hud")}) and GeoNames – updated ${dataUpdated()}.`}
      toc={TOC}
      wide
    >
      <p className="lead2">
        Every number on AreaZips comes from a public source. This page lists
        each source with what we use it for, its licence, version and download
        date, and the rules we use to turn the files into pages. Data updated{" "}
        {dataUpdated()}.
      </p>

      <h2 id="sources">Sources</h2>
      <SourcesTable sources={data.sources} />
      <p>
        We record the version and download date of every file when we build the
        data, and update this table each time the data changes.
      </p>

      <h2 id="rules">Rules we use</h2>
      <p>
        Some answers need a rule, not just a file. These are the rules our data
        build applies; most of the wording comes straight from it.
      </p>
      <DataRules rules={data.rules} ctNote={data.state_notes.ct} />

      <h2 id="names">Names we use</h2>
      <dl className="rules">
        <div>
          <dt>ZIP code</dt>
          <dd>
            The 5-digit code the US Postal Service (USPS) uses for mail. A ZIP
            code is a set of delivery routes, not an area with a border.
          </dd>
        </div>
        <div>
          <dt>ZIP code vs ZCTA (2020 ZCTA boundary)</dt>
          <dd>
            A ZIP Code Tabulation Area (ZCTA) is the Census Bureau’s map shape
            for a ZIP code, built from 2020 census blocks. It is close to the
            ZIP’s delivery area, but not the same: USPS does not publish ZIP
            borders and changes routes over time. All shapes on our maps are
            2020 ZCTAs.
          </dd>
        </div>
        <div>
          <dt>PO Box / unique ZIP</dt>
          <dd>
            A ZIP code without a ZCTA shape: PO Boxes, a single building, a
            university, a company or a government office. We show them as small
            squares on the map and in their own tab or filter.
          </dd>
        </div>
        <div>
          <dt>ZIP location</dt>
          <dd>
            One point per ZIP code (see the rule above). Distances and “within a
            radius” searches use it.
          </dd>
        </div>
        <div>
          <dt>ZCTA population estimate</dt>
          <dd>
            People living in the ZCTA, from the American Community Survey (ACS)
            5-year estimates. It is an estimate with a margin of error, largest
            for small areas.
          </dd>
        </div>
        <div>
          <dt>Share of addresses vs share of land</dt>
          <dd>
            For a ZIP in more than one county, the address share (HUD-USPS file)
            counts mail addresses in each county; the land share (Census 2020)
            measures land area. They answer different questions and can differ a
            lot.
          </dd>
        </div>
      </dl>

      <h2 id="limits">Limits you should know</h2>
      <ul>
        {data.limits.map((limit) => (
          <li key={limit}>{limit}</li>
        ))}
        <li>
          Census and HUD files are a few months to a few years old when they are
          released.
        </li>
      </ul>

      <h2 id="credits">Map, software and fonts</h2>
      <ul>
        <li>
          Street map (only when you turn it on): map data ©{" "}
          <a href="https://www.openstreetmap.org/copyright" rel="noopener">
            OpenStreetMap contributors
          </a>{" "}
          (ODbL), tiles and styles by{" "}
          <a href="https://openfreemap.org/" rel="noopener">
            OpenFreeMap
          </a>
          , drawn with MapLibre GL JS (BSD 3-Clause).
        </li>
        <li>
          Excel files: write-excel-file (MIT). QR code on map pictures: uqr
          (MIT). Site: Next.js and React (MIT).
        </li>
        <li>
          Icons: partly based on Lucide (ISC). Fonts: Plus Jakarta Sans and
          JetBrains Mono (SIL Open Font License 1.1).
        </li>
      </ul>

      <h2 id="credit">How to credit AreaZips</h2>
      <p>
        If you use a map picture or a list from AreaZips in a report or on a
        website, please add this line (GeoNames data needs credit under CC BY
        4.0):
      </p>
      <CopyLine text={CREDIT_LINE} />
      <p>
        Spotted a mistake?{" "}
        <Link prefetch={false} href="/contact/">
          Tell us
        </Link>{" "}
        – we fix data errors first.
      </p>
      <p>
        AreaZips is built and maintained by {FOUNDER.name}; read why and how on
        the{" "}
        <Link prefetch={false} href="/about/">
          About AreaZips
        </Link>{" "}
        page.
      </p>
    </TextPage>
  );
}
