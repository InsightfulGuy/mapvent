import type { FilterKey, LoadedEvent, UserLocation } from "./types"
import type { TimeWindow } from "./time"
import { distanceM, NEAR_RADIUS_M } from "./geo"

export interface ResultItem {
  event: LoadedEvent
  /** metres */
  distance?: number
  running: boolean
}

export interface FilterResult {
  items: ResultItem[]
  /** hidden because stepFree is null */
  unknownAccessHidden: number
}

export function applyFilters(
  events: LoadedEvent[],
  window: TimeWindow,
  filters: FilterKey[],
  location: UserLocation | null,
  now: Date,
): FilterResult {
  const nowMs = now.getTime()
  const has = (f: FilterKey) => filters.includes(f)
  const useNear = has("near") && location !== null
  let unknownAccessHidden = 0
  const items: ResultItem[] = []

  for (const e of events) {
    if (e.endMs <= nowMs) continue
    if (!(e.endMs > window.from && e.startMs < window.to)) continue

    if (has("free") && e.price !== 0) continue
    if (has("music") && e.category !== "music") continue

    let distance: number | undefined
    if (useNear) {
      distance = distanceM(location, e.coordinates)
      if (distance > NEAR_RADIUS_M) continue
    }

    // unknown != no, count them so the ui can say so
    if (has("stepFree") && e.accessibility.stepFree !== true) {
      if (e.accessibility.stepFree === null) unknownAccessHidden++
      continue
    }

    items.push({ event: e, distance, running: e.startMs <= nowMs })
  }

  items.sort((a, b) =>
    useNear ? (a.distance ?? 0) - (b.distance ?? 0) || a.event.startMs - b.event.startMs : a.event.startMs - b.event.startMs,
  )
  return { items, unknownAccessHidden }
}

export const FILTER_LABELS: Record<FilterKey, string> = {
  free: "Free",
  near: "Near me",
  music: "Music",
  stepFree: "Step-free",
}
