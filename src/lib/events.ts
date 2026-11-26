// sample events get copied onto last/this/next week so the demo never looks empty
// (last week is for sunday night after midnight). real events stay as they are

import type { EventItem, EventsFile, LoadedEvent } from "./types"
import { addZurichDays, zurichDate, zurichParts } from "./time"

const DAY = 24 * 60 * 60 * 1000
export const SAMPLE_WEEK_OFFSETS = [-1, 0, 1]

export async function loadEvents(): Promise<EventsFile> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/events.json`)
  if (!res.ok) throw new Error(`Could not load events (${res.status})`)
  const data = (await res.json()) as EventsFile
  if (!Array.isArray(data.events)) throw new Error("events.json has no events list")
  return data
}

// monday 00:00 zurich
function mondayOf(date: Date): Date {
  const p = zurichParts(date)
  return zurichDate(p.year, p.month, p.day - (p.weekday - 1))
}

function daysSinceAnchor(anchor: string, now: Date): number {
  const [y, m, d] = anchor.split("-").map(Number)
  const thisMonday = zurichParts(mondayOf(now))
  return Math.round(
    (Date.UTC(thisMonday.year, thisMonday.month - 1, thisMonday.day) - Date.UTC(y, m - 1, d)) / DAY,
  )
}

function toLoaded(e: EventItem): LoadedEvent {
  return { ...e, startMs: Date.parse(e.start), endMs: Date.parse(e.end) }
}

export function prepareEvents(file: EventsFile, now: Date): LoadedEvent[] {
  const real = file.events.filter((e) => !e.sample).map(toLoaded)
  const samples = file.events.filter((e) => e.sample)
  if (!samples.length || !file.sampleAnchorWeek) return [...real, ...samples.map(toLoaded)]

  const baseShift = daysSinceAnchor(file.sampleAnchorWeek, now)
  const shifted: LoadedEvent[] = []
  for (const week of SAMPLE_WEEK_OFFSETS) {
    const days = baseShift + week * 7
    for (const e of samples) {
      const start = addZurichDays(new Date(e.start), days)
      const end = addZurichDays(new Date(e.end), days)
      shifted.push({
        ...e,
        // e.g. jazz-jam-tuesday@2026-12-08
        id: `${e.id}@${start.toISOString().slice(0, 10)}`,
        start: start.toISOString(),
        end: end.toISOString(),
        startMs: start.getTime(),
        endMs: end.getTime(),
      })
    }
  }
  return [...real, ...shifted].sort((a, b) => a.startMs - b.startMs)
}

export function venuesFrom(events: LoadedEvent[]): Map<string, { id: string; name: string }> {
  const map = new Map<string, { id: string; name: string }>()
  for (const e of events) map.set(e.venueId, { id: e.venueId, name: e.venueName })
  return map
}
