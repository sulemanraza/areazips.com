import { notFound } from "next/navigation";
import { LocationPageView } from "@/components/location/LocationPageView";
import { dataUpdated } from "@/lib/data/build-data";
import { loadCityPage } from "@/lib/data/build-locations";
import { cityMeta, pageMetadata } from "@/lib/seo";
import { moreCityPages, type CityPageLink } from "@/lib/us/city-links";
import { sharedZipsNote } from "@/lib/us/city-notes";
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
    cityMeta(city, cityPath(city), page.summary, page.noindex),
  );
}

/** Every launch city page with data (for "More city ZIP code pages" and shared ZIPs). */
function launchCityPages() {
  return LAUNCH_CITIES.flatMap((c) => {
    const page = loadCityPage(c.state, c.slug);
    return page ? [{ city: c, page }] : [];
  });
}

/** City page: answer box, facts, map + list, counties, nearby cities, FAQ – all from data. */
export default async function CityPage({
  params,
}: PageProps<"/zip-codes/[st]/[city]">) {
  const { st, city: slug } = await params;
  const { city, state, page } = loadCity(st, slug);
  const others = launchCityPages().filter((o) => o.page.path !== page.path);
  const links: CityPageLink[] = others.map((o) => ({
    name: o.page.place,
    state: o.page.state,
    href: o.page.path,
    zips: o.page.summary.zips,
    center: o.page.center,
  }));
  const shared = sharedZipsNote(
    page.name,
    page.members ?? [],
    others.map((o) => ({ name: o.page.place, zips: o.page.members ?? [] })),
  );
  return (
    <LocationPageView
      page={page}
      moreCities={moreCityPages(
        { href: page.path, state: page.state, center: page.center },
        links,
      )}
      extraNotes={shared ? [shared] : []}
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
