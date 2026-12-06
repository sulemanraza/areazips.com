import { notFound } from "next/navigation";
import { LocationPageView } from "@/components/location/LocationPageView";
import { dataUpdated } from "@/lib/data/build-data";
import { loadStatePage } from "@/lib/data/build-locations";
import { pageMetadata, stateMeta } from "@/lib/seo";
import {
  LAUNCH_STATE_CODES,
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
  return pageMetadata(stateMeta(state, statePath(st), page.noindex));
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
      updated={dataUpdated()}
      crumbs={[
        { name: "Home", path: "/" },
        { name: "ZIP codes", path: "/zip-codes/" },
        { name: state.name, path: statePath(st) },
      ]}
    />
  );
}
