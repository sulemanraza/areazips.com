import { EXAMPLE_MILES, NEAR_ME_MILES } from "./content";
import { NearMeButton } from "./NearMeButton";

/** "ZIP codes near me" buttons: pick a distance, allow location, see the results. */
export function NearMe() {
  return (
    <section className="sec near" aria-labelledby="near-title">
      <div>
        <span className="eyebrow">Near me</span>
        <h2 id="near-title">ZIP codes near me: within {EXAMPLE_MILES} miles</h2>
        <p className="muted m-0">
          To list the ZIP codes near me, pick a distance and allow location: you
          see every ZIP code around you on the map. Your location stays in your
          browser.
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
