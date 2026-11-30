// external fallback, off: directions happen in the app (TransitPanel)
// flip to true to show a small "open in another app" link again
export const SHOW_EXTERNAL_DIRECTIONS = false

// google maps transit link, empty origin = current location

import type { LatLng } from "./geo"

export function transitDirectionsUrl(to: LatLng): string {
  const params = new URLSearchParams({
    api: "1",
    destination: `${to.lat},${to.lng}`,
    travelmode: "transit",
  })
  return `https://www.google.com/maps/dir/?${params}`
}
