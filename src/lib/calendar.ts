// reads calendar files (.ics, also the older .vcs) and turns events into pins.
// no library: the format is plain text lines like "DTSTART;TZID=Europe/Zurich:20261205T200000"
// spec: RFC 5545. only what we need: title, start/end, location, notes, link

import { findPlace } from "./transit"
import { TZ } from "./time"

export interface CalendarEntry {
  id: string
  title: string
  startMs: number
  endMs: number
  locationText: string // as written in the calendar
  venueName: string // what we show, the found place or the text
  coordinates: { lat: number; lng: number } | null // null = location not found yet
  notes: string
  url: string | null
}

interface ParsedEvent {
  uid: string
  title: string
  startMs: number
  endMs: number
  location: string
  geo: { lat: number; lng: number } | null
  notes: string
  url: string | null
}

// long lines are folded: a line starting with a space or tab continues the one before
const unfold = (text: string) => text.replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "")

// "\," "\;" "\n" are escaped in values
const unescape = (v: string) => v.replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1")

// .vcs files from samsung phones sometimes use quoted-printable ("=C3=BC" = ü)
function decodeQP(v: string) {
  const bytes: number[] = []
  const s = v.replace(/=\n/g, "")
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "=" && /^[0-9A-F]{2}$/i.test(s.slice(i + 1, i + 3))) {
      bytes.push(parseInt(s.slice(i + 1, i + 3), 16))
      i += 2
    } else bytes.push(s.charCodeAt(i))
  }
  return new TextDecoder().decode(new Uint8Array(bytes))
}

// "DTSTART;TZID=Europe/Zurich:2026..." -> name, params, value. ":" inside quotes belongs to a param
function parseLine(line: string) {
  let inQuotes = false
  let colon = -1
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"') inQuotes = !inQuotes
    else if (line[i] === ":" && !inQuotes) {
      colon = i
      break
    }
  }
  if (colon < 0) return null
  const [name, ...rest] = line.slice(0, colon).split(";")
  const params: Record<string, string> = {}
  for (const p of rest) {
    const [k, v = ""] = p.split("=")
    params[k.toUpperCase()] = v.replace(/^"|"$/g, "")
  }
  let value = line.slice(colon + 1)
  if (params.ENCODING?.toUpperCase() === "QUOTED-PRINTABLE") value = decodeQP(value)
  return { name: name.toUpperCase(), params, value }
}

// wall clock time in some time zone -> real moment. same trick as zurichDate in time.ts, any zone
function wallTimeToMs(tz: string, y: number, mo: number, d: number, h: number, mi: number, s: number): number {
  let fmt: Intl.DateTimeFormat
  try {
    fmt = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" })
  } catch {
    // unknown zone name (outlook writes "W. Europe Standard Time") -> assume zurich
    return wallTimeToMs(TZ, y, mo, d, h, mi, s)
  }
  const offset = (ms: number) => {
    const p = Object.fromEntries(fmt.formatToParts(ms).map((x) => [x.type, Number(x.value)]))
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000
  }
  const asUtc = Date.UTC(y, mo - 1, d, h, mi, s)
  const first = asUtc - offset(asUtc)
  return asUtc - offset(first) // second pass fixes summer/winter time switches
}

// "20261205T200000Z", "20261205T200000" or "20261205" (all day)
function parseDate(value: string, tzid?: string): { ms: number; allDay: boolean } | null {
  const m = value.trim().match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/)
  if (!m) return null
  const [, y, mo, d, h, mi, s, z] = m
  if (h === undefined) return { ms: wallTimeToMs(TZ, +y, +mo, +d, 0, 0, 0), allDay: true }
  if (z) return { ms: Date.UTC(+y, +mo - 1, +d, +h, +mi, +(s ?? 0)), allDay: false }
  // no zone given ("floating") -> zurich
  return { ms: wallTimeToMs(tzid || TZ, +y, +mo, +d, +h, +mi, +(s ?? 0)), allDay: false }
}

// "PT1H30M", "P1D"
function parseDuration(v: string): number | null {
  const m = v.match(/^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/)
  if (!m) return null
  const [, w = 0, d = 0, h = 0, mi = 0, s = 0] = m.map((x) => (x === undefined ? 0 : x))
  return ((+w * 7 + +d) * 86400 + +h * 3600 + +mi * 60 + +s) * 1000
}

export function parseCalendar(text: string): ParsedEvent[] {
  const events: ParsedEvent[] = []
  let cur: Record<string, { params: Record<string, string>; value: string }> | null = null

  for (const line of unfold(text).split("\n")) {
    const trimmed = line.trim()
    if (trimmed.toUpperCase() === "BEGIN:VEVENT") cur = {}
    else if (trimmed.toUpperCase() === "END:VEVENT" && cur) {
      const start = cur.DTSTART && parseDate(cur.DTSTART.value, cur.DTSTART.params.TZID)
      if (start) {
        const end = cur.DTEND && parseDate(cur.DTEND.value, cur.DTEND.params.TZID)
        const dur = cur.DURATION && parseDuration(cur.DURATION.value)
        // no end given: all day = one day, otherwise assume 2 h so "is it over" works
        const endMs = end ? end.ms : dur ? start.ms + dur : start.ms + (start.allDay ? 86_400_000 : 2 * 3_600_000)
        const [lat, lng] = (cur.GEO?.value ?? "").split(/[;,]/).map(Number)
        events.push({
          uid: cur.UID?.value ?? "",
          title: unescape(cur.SUMMARY?.value ?? "").trim() || "Untitled event",
          startMs: start.ms,
          endMs,
          location: unescape(cur.LOCATION?.value ?? "").trim(),
          geo: Number.isFinite(lat) && Number.isFinite(lng) && (lat || lng) ? { lat, lng } : null,
          notes: unescape(cur.DESCRIPTION?.value ?? "").trim(),
          url: /^https:\/\//.test(cur.URL?.value ?? "") ? cur.URL!.value : null,
        })
      }
      cur = null
    } else if (cur) {
      const p = parseLine(line)
      // first one wins (alarms inside an event have their own DESCRIPTION)
      if (p && !cur[p.name]) cur[p.name] = { params: p.params, value: p.value }
    }
  }
  return events
}
// note: repeating events (RRULE) only give their first date

export const looksLikeCalendar = (text: string) => /BEGIN:VEVENT/i.test(text)

// fair use: a whole exported calendar can have hundreds of events. only look at the coming weeks
const HORIZON_MS = 60 * 86_400_000
const MAX_LOOKUPS = 20

export interface ImportResult {
  entries: CalendarEntry[]
  skippedPast: number
  notFound: number
}

// parse + find each location. the location text is the only thing that leaves the device
export async function importCalendar(text: string, now: number, signal?: AbortSignal): Promise<ImportResult> {
  const parsed = parseCalendar(text)
  const upcoming = parsed.filter((e) => e.endMs > now && e.startMs < now + HORIZON_MS).sort((a, b) => a.startMs - b.startMs)
  const entries: CalendarEntry[] = []
  let notFound = 0
  let lookups = 0

  for (const e of upcoming) {
    let coordinates = e.geo
    let venueName = e.location.split("\n")[0]
    if (!coordinates && e.location && lookups < MAX_LOOKUPS) {
      lookups++
      // full text first, then just the part before the first comma/line ("Rote Fabrik")
      const variants = [...new Set([e.location.replace(/\n+/g, ", "), e.location.split(/[\n,]/)[0].trim()])].filter(Boolean)
      for (const v of variants) {
        const place = await findPlace(v, signal).catch(() => null)
        if (place) {
          coordinates = { lat: place.lat, lng: place.lng }
          venueName = place.name
          break
        }
      }
    }
    if (!coordinates) notFound++
    entries.push({
      id: `${e.uid || e.title}@${e.startMs}`,
      title: e.title,
      startMs: e.startMs,
      endMs: e.endMs,
      locationText: e.location,
      venueName: venueName || "No location",
      coordinates,
      notes: e.notes,
      url: e.url,
    })
  }
  return { entries, skippedPast: parsed.length - upcoming.length, notFound }
}
