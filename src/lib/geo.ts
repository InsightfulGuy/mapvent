export interface LatLng {
  lat: number
  lng: number
}

export const ZURICH_CENTER: LatLng = { lat: 47.3769, lng: 8.5417 }

// ~25 min walk
export const NEAR_RADIUS_M = 2000

// further than this = probably not in zurich
export const OUTSIDE_CITY_M = 15000

// approximate, TODO check on osm
export const AREAS: { id: string; name: string; lat: number; lng: number }[] = [
  { id: "altstadt", name: "Altstadt (Kreis 1)", lat: 47.3717, lng: 8.5423 },
  { id: "wiedikon", name: "Wiedikon (Kreis 3)", lat: 47.3705, lng: 8.5195 },
  { id: "kreis4", name: "Langstrasse (Kreis 4)", lat: 47.3779, lng: 8.5262 },
  { id: "kreis5", name: "Zürich-West (Kreis 5)", lat: 47.3869, lng: 8.5205 },
  { id: "seefeld", name: "Seefeld (Kreis 8)", lat: 47.3573, lng: 8.5525 },
  { id: "wipkingen", name: "Wipkingen (Kreis 10)", lat: 47.3933, lng: 8.5285 },
  { id: "oerlikon", name: "Oerlikon (Kreis 11)", lat: 47.4111, lng: 8.5442 },
]

// haversine, metres
export function distanceM(a: LatLng, b: LatLng): number {
  const R = 6371000
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

export function formatDistance(m: number): string {
  if (m < 1000) return `${Math.round(m / 50) * 50} m`
  return `${(m / 1000).toFixed(1)} km`
}
