import { roundPoint, type LatLng } from "./geo";

/** Decimals kept from the browser location (~100 m): enough for a ZIP search, less exact in share links. */
const LOCATION_DECIMALS = 3;

/** Shown when location is denied, fails, or the browser has none (UX: say what to do instead). */
export const LOCATION_OFF = "Location is off. Type a ZIP code or city instead.";

/**
 * Ask the browser for the user's position. The position stays in the browser;
 * it is never sent to AreaZips.
 */
export function getCurrentPoint(): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error(LOCATION_OFF));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) =>
        resolve(
          roundPoint(
            { lat: p.coords.latitude, lng: p.coords.longitude },
            LOCATION_DECIMALS,
          ),
        ),
      () => reject(new Error(LOCATION_OFF)),
      { maximumAge: 600_000, timeout: 15_000 },
    );
  });
}
