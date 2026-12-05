import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { Cta } from "@/components/layout/Cta";
import { PageIntro } from "@/components/layout/PageIntro";
import {
  LAUNCH_STATE_CODES,
  getState,
  hasStatePage,
  statePath,
} from "@/lib/locations";
import { pageMetadata, stateMeta } from "@/lib/seo";

// Only launch states are built; any other code is a 404 (required for static export).
export const dynamicParams = false;

export function generateStaticParams() {
  return LAUNCH_STATE_CODES.map((st) => ({ st }));
}

function loadState(code: string) {
  const state = getState(code);
  if (!state || !hasStatePage(code)) notFound();
  return state;
}

export async function generateMetadata({
  params,
}: PageProps<"/zip-codes/[st]">) {
  const { st } = await params;
  return pageMetadata(stateMeta(loadState(st), statePath(st)));
}

// Step 4 adds the answer box, facts, map, ZIP list, counties, cities and FAQ from data.
export default async function StatePage({
  params,
}: PageProps<"/zip-codes/[st]">) {
  const { st } = await params;
  const state = loadState(st);
  return (
    <>
      <Breadcrumbs
        crumbs={[
          { name: "Home", path: "/" },
          { name: "ZIP codes", path: "/zip-codes/" },
          { name: state.name },
        ]}
      />
      <PageIntro
        title={`${state.name} ZIP codes: `}
        highlight="map and full list"
      />
      <Cta
        id="cta"
        title={`ZIP codes around a ${state.name} city?`}
        highlight="Open the radius tool."
        href="/#tool"
        label="Open the radius tool"
      />
    </>
  );
}
