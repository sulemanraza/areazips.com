import { roundPoint, type LatLng } from "./geo";

/** Decimals kept from the browser location (~100 m): enough for a ZIP search, less exact in share links. */
const LOCATION_DECIMALS = 3;

export const LOCATION_MESSAGES = {
  unsupported: "Location is not available in this browser.",
  denied: "Location permission was not given.",
} as const;

/**
 * Ask the browser for the user's position. The position stays in the browser;
 * it is never sent to AreaZips.
 */
export function getCurrentPoint(): Promise<LatLng> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error(LOCATION_MESSAGES.unsupported));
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
      () => reject(new Error(LOCATION_MESSAGES.denied)),
      { maximumAge: 600_000, timeout: 15_000 },
    );
  });
}
