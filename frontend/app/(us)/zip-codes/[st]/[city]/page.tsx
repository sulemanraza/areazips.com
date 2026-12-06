import { notFound } from "next/navigation";
import { LocationPageView } from "@/components/location/LocationPageView";
import { dataUpdated } from "@/lib/data/build-data";
import { loadCityPage } from "@/lib/data/build-locations";
import { cityMeta, pageMetadata } from "@/lib/seo";
import {
  LAUNCH_CITIES,
  cityPath,
  getCity,
  getState,
  hasStatePage,
  statePath,
} from "@/lib/us/locations";

// Only launch cities are built; anything else is a 404 (required for static export).
export const dynamicParams = false;

export function generateStaticParams() {
  return LAUNCH_CITIES.map((city) => ({ st: city.state, city: city.slug }));
}

function loadCity(st: string, slug: string) {
  const city = getCity(st, slug);
  const state = getState(st);
  const page = city ? loadCityPage(st, slug) : null;
  if (!city || !state || !page) notFound();
  return { city, state, page };
}

export async function generateMetadata({
  params,
}: PageProps<"/zip-codes/[st]/[city]">) {
  const { st, city: slug } = await params;
  const { city, page } = loadCity(st, slug);
  return pageMetadata(
    cityMeta(city, cityPath(city), page.summary.zips, page.noindex),
  );
}

/** City page: answer box, facts, map + list, counties, nearby cities, FAQ – all from data. */
export default async function CityPage({
  params,
}: PageProps<"/zip-codes/[st]/[city]">) {
  const { st, city: slug } = await params;
  const { city, state, page } = loadCity(st, slug);
  return (
    <LocationPageView
      page={page}
      updated={dataUpdated()}
      crumbs={[
        { name: "Home", path: "/" },
        { name: "ZIP codes", path: "/zip-codes/" },
        // States without their own page yet are shown as plain text.
        {
          name: state.name,
          path: hasStatePage(st) ? statePath(st) : undefined,
        },
        { name: city.name, path: cityPath(city) },
      ]}
    />
  );
}
