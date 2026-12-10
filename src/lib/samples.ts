// which sample events show on the map when "sample events" is on: the coming week
import type { LoadedEvent } from "./types"

export interface ResultItem {
  event: LoadedEvent
  running: boolean // already started, not over yet
}

const WEEK_MS = 7 * 86_400_000

export function upcomingSamples(events: LoadedEvent[], now: Date): ResultItem[] {
  const nowMs = now.getTime()
  return events
    .filter((e) => e.endMs > nowMs && e.startMs < nowMs + WEEK_MS)
    .sort((a, b) => a.startMs - b.startMs)
    .map((event) => ({ event, running: event.startMs <= nowMs }))
}
