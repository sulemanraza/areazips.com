import { EXAMPLE_MILES, NEAR_ME_MILES } from "./content";
import { NearMeButton } from "./NearMeButton";

/** "ZIP codes near me" buttons: pick a distance, allow location, see the results. */
export function NearMe() {
  return (
    <section className="sec near" aria-labelledby="near-title">
      <div>
        <span className="eyebrow">Near me</span>
        <h2 id="near-title">ZIP codes within {EXAMPLE_MILES} miles of me</h2>
        <p className="muted m-0">
          Pick a distance, allow location, and see every ZIP code around you.
          Your location stays in your browser.
        </p>
      </div>
      <div className="row flex-wrap">
        {NEAR_ME_MILES.map((mi) => (
          <NearMeButton key={mi} miles={mi}>
            {mi} miles
          </NearMeButton>
        ))}
      </div>
    </section>
  );
}
