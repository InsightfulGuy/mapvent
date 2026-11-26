// google maps transit link, empty origin = current location
// TODO sbb link

import type { LatLng } from "./geo"

export function transitDirectionsUrl(to: LatLng): string {
  const params = new URLSearchParams({
    api: "1",
    destination: `${to.lat},${to.lng}`,
    travelmode: "transit",
  })
  return `https://www.google.com/maps/dir/?${params}`
}
