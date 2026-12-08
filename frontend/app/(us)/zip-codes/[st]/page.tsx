import { notFound } from "next/navigation";
import { LocationPageView } from "@/components/location/LocationPageView";
import { dataUpdated } from "@/lib/data/build-data";
import { loadCityPage, loadStatePage } from "@/lib/data/build-locations";
import { namesakeCity, type FeaturedCity } from "@/lib/us/location-page";
import { pageMetadata, stateMeta } from "@/lib/seo";
import {
  LAUNCH_STATE_CODES,
  cityPath,
  getState,
  hasStatePage,
  statePath,
} from "@/lib/us/locations";

// Only launch states are built; any other code is a 404 (required for static export).
export const dynamicParams = false;

export function generateStaticParams() {
  return LAUNCH_STATE_CODES.map((st) => ({ st }));
}

function loadState(code: string) {
  const state = getState(code);
  const page = state && hasStatePage(code) ? loadStatePage(code) : null;
  if (!state || !page) notFound();
  return { state, page };
}

export async function generateMetadata({
  params,
}: PageProps<"/zip-codes/[st]">) {
  const { st } = await params;
  const { state, page } = loadState(st);
  return pageMetadata(
    stateMeta(state, statePath(st), page.summary, page.noindex),
  );
}

/** The state's namesake city page with its numbers, or null. */
function featuredOf(st: string, stateName: string): FeaturedCity | null {
  const city = namesakeCity(st, stateName);
  const page = city ? loadCityPage(st, city.slug) : null;
  if (!city || !page) return null;
  return {
    name: city.name,
    href: cityPath(city),
    zips: page.summary.zips,
    groups: page.summary.groups.length,
    boroughs: page.summary.boroughs,
  };
}

/** State page: answer box, facts, map + list, counties, cities, FAQ – all from data. */
export default async function StatePage({
  params,
}: PageProps<"/zip-codes/[st]">) {
  const { st } = await params;
  const { state, page } = loadState(st);
  return (
    <LocationPageView
      page={page}
      featured={featuredOf(st, state.name)}
      updated={dataUpdated()}
      crumbs={[
        { name: "Home", path: "/" },
        { name: "ZIP codes", path: "/zip-codes/" },
        { name: state.name, path: statePath(st) },
      ]}
    />
  );
}
