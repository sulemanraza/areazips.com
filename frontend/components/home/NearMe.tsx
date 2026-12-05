"use client";

import { NEAR_ME_EVENT, type NearMeDetail } from "@/lib/events";
import { EXAMPLE_MILES, NEAR_ME_MILES } from "./content";

/** "ZIP codes near me" buttons: set the radius, ask for location, scroll to the tool. */
export function NearMe() {
  const go = (miles: number) => {
    window.dispatchEvent(
      new CustomEvent<NearMeDetail>(NEAR_ME_EVENT, { detail: { miles } }),
    );
    document.getElementById("tool")?.scrollIntoView({ block: "start" });
  };
  return (
    <section className="sec near" aria-labelledby="near-title">
      <div>
        <span className="eyebrow">Near me</span>
        <h2 id="near-title">ZIP codes within {EXAMPLE_MILES} miles of me</h2>
        <p className="muted m-0">
          Pick a distance, allow location, and see every ZIP code around you.
          Your location is not sent to us.
        </p>
      </div>
      <div className="row flex-wrap">
        {NEAR_ME_MILES.map((mi) => (
          <button key={mi} type="button" className="btn" onClick={() => go(mi)}>
            {mi} miles
          </button>
        ))}
      </div>
    </section>
  );
}
