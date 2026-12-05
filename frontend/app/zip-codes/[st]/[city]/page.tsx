import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Cta } from "@/components/layout/Cta";
import { PageIntro } from "@/components/layout/PageIntro";
import {
  LAUNCH_CITIES,
  cityPath,
  getCity,
  getState,
  hasStatePage,
  stateAbbr,
  statePath,
} from "@/lib/locations";
import { cityMeta, pageMetadata } from "@/lib/seo";

// Only launch cities are built; anything else is a 404 (required for static export).
export const dynamicParams = false;

export function generateStaticParams() {
  return LAUNCH_CITIES.map((city) => ({ st: city.state, city: city.slug }));
}

function loadCity(st: string, slug: string) {
  const city = getCity(st, slug);
  const state = getState(st);
  if (!city || !state) notFound();
  return { city, state };
}

export async function generateMetadata({
  params,
}: PageProps<"/zip-codes/[st]/[city]">) {
  const { st, city: slug } = await params;
  const { city } = loadCity(st, slug);
  return pageMetadata(cityMeta(city, cityPath(city)));
}

// Step 4 adds the answer box, facts, map, ZIP list, counties, nearby cities and FAQ from data.
export default async function CityPage({
  params,
}: PageProps<"/zip-codes/[st]/[city]">) {
  const { st, city: slug } = await params;
  const { city, state } = loadCity(st, slug);
  const place = `${city.name}, ${stateAbbr(city.state)}`;
  return (
    <>
      <Breadcrumbs
        crumbs={[
          { name: "Home", path: "/" },
          { name: "ZIP codes", path: "/zip-codes/" },
          // States without their own page yet are shown as plain text.
          {
            name: state.name,
            path: hasStatePage(st) ? statePath(st) : undefined,
          },
          { name: city.name },
        ]}
      />
      <PageIntro title={`${place} ZIP codes: `} highlight="map and full list" />
      <Cta
        id="cta"
        title={`ZIP codes within a radius of ${city.name}?`}
        highlight="Open the radius tool."
        href="/#tool"
        label={`ZIP codes near ${city.name}`}
      />
    </>
  );
}
