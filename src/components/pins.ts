import { CATEGORY_INFO, formatPrice } from "../lib/categories"
import type { ResultItem } from "../lib/filters"
import { formatDay, formatTime } from "../lib/time"

export interface VenueGroup {
  venueId: string
  venueName: string
  lat: number
  lng: number
  items: ResultItem[]
}

export const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false

// one pin per venue
export function groupByVenue(items: ResultItem[]): VenueGroup[] {
  const groups = new Map<string, VenueGroup>()
  for (const item of items) {
    const e = item.event
    const g = groups.get(e.venueId) ?? { venueId: e.venueId, venueName: e.venueName, lat: e.coordinates.lat, lng: e.coordinates.lng, items: [] }
    g.items.push(item)
    groups.set(e.venueId, g)
  }
  return [...groups.values()]
}

export function pinLabel(g: VenueGroup): string {
  const first = g.items[0].event
  const what = `${CATEGORY_INFO[first.category].label}: ${first.title}, ${formatDay(first.startMs)} ${formatTime(first.startMs)}, ${formatPrice(first.price)}`
  return g.items.length === 1 ? `${g.venueName}. ${what}` : `${g.venueName}, ${g.items.length} events. First: ${what}`
}

export function pinHtml(g: VenueGroup, selected: boolean, inPlan: boolean): string {
  const first = g.items[0].event
  const classes = ["pin", selected && "pin--selected", inPlan && "pin--planned"].filter(Boolean).join(" ")
  const count = g.items.length > 1 ? `<span class="pin__count">${g.items.length}</span>` : ""
  const free = g.items.some((i) => i.event.price === 0) ? `<span class="pin__free">Free</span>` : ""
  const planned = inPlan ? `<span class="pin__planned" title="In My evening">★</span>` : ""
  return `<span class="${classes}"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" fill-rule="evenodd" d="${CATEGORY_INFO[first.category].path}"/></svg>${count}${planned}</span>${free}`
}
