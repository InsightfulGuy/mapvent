// keep in sync with scripts/check-events.mjs

export const CATEGORIES = ["music", "art", "party", "talk", "sport", "other"] as const
export type Category = (typeof CATEGORIES)[number]

export interface Accessibility {
  /** null = unknown */
  stepFree: boolean | null
  quiet: boolean | null
  notes: string
}

export interface EventItem {
  id: string
  title: string
  category: Category
  /** ISO with offset */
  start: string
  end: string
  venueId: string
  venueName: string
  coordinates: { lat: number; lng: number }
  /** CHF, 0 = free */
  price: number
  accessibility: Accessibility
  sourceUrl: string | null
  shortDescription: string
  sample: boolean
}

export interface EventsFile {
  schemaVersion: 1
  note?: string
  /** YYYY-MM-DD, monday */
  sampleAnchorWeek?: string
  events: EventItem[]
}

export interface LoadedEvent extends EventItem {
  startMs: number
  endMs: number
}

// your position, only in memory (never in the url or storage)
export interface UserLocation {
  source: "gps"
  lat: number
  lng: number
  label: string
}
