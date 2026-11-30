// public transport connections from transport.opendata.ch
// open data, no key, CORS allowed. docs: https://transport.opendata.ch/docs.html
// the data has to be credited wherever it's shown (ATTRIBUTION below)

const API = "https://transport.opendata.ch/v1"
const TIMEOUT_MS = 10_000
// fair use: cache instead of asking the same thing again. realtime changes every ~30 s,
// so 2 min is short enough to stay current
const CACHE_MS = 2 * 60_000

export const ATTRIBUTION = { text: "Timetable data: opentransportdata.swiss", url: "https://opentransportdata.swiss" }

// ---------- what the app works with ----------

export interface StopTime {
  name: string
  platform: string | null
  timeMs: number
  delayMin: number | null // null = no realtime info
}

export type Leg = { kind: "walk"; minutes: number } | { kind: "ride"; line: string; direction: string; from: StopTime; to: StopTime }

export interface Connection {
  id: string
  departMs: number
  arriveMs: number
  durationMin: number
  transfers: number
  walkStartMin: number
  walkEndMin: number
  lines: string[] // "S2", "Tram 4"
  firstPlatform: string | null
  departDelayMin: number | null
  legs: Leg[]
}

export interface Stop {
  id: string
  name: string
}

export type TransitErrorKind = "offline" | "timeout" | "throttled" | "server" | "bad-response"

export class TransitError extends Error {
  kind: TransitErrorKind
  constructor(kind: TransitErrorKind, message: string = kind) {
    super(message)
    this.kind = kind
  }
}

// the caller cancelled (panel closed). not an error worth showing
export const isAbort = (err: unknown) => err instanceof DOMException && err.name === "AbortError"

// ---------- raw api shapes, only the fields we read ----------
// times are read from the *Timestamp fields (unix seconds): the iso strings look like
// "2026-11-30T19:31:00+0100" (no colon in the offset), which safari doesn't reliably parse

interface RawCheckpoint {
  station?: { id?: string | null; name?: string | null } | null
  departureTimestamp?: number | null
  arrivalTimestamp?: number | null
  delay?: number | null
  platform?: string | null
  prognosis?: { platform?: string | null } | null
}

interface RawJourney {
  category?: string | null // "S", "T", "B"
  categoryCode?: number | null // 5 s-bahn, 6 bus, 9 tram (documented)
  number?: string | null
  to?: string | null
}

interface RawSection {
  journey?: RawJourney | null // null = walk
  walk?: { duration?: number | null } | null // seconds
  departure: RawCheckpoint
  arrival: RawCheckpoint
}

interface RawConnection {
  from: RawCheckpoint
  to: RawCheckpoint
  transfers?: number | null
  sections?: RawSection[] | null
}

interface RawLocation {
  id?: string | null // addresses and places have none
  name?: string | null
  type?: string | null
  coordinate?: { x?: number | null; y?: number | null } | null // x = latitude, y = longitude (sic)
}

// ---------- helpers ----------

// 3 decimals ~ 100 m. used for the user's position before it leaves the device
export const roundCoord = (n: number) => Math.round(n * 1000) / 1000
export const coordQuery = (lat: number, lng: number, round = true) =>
  round ? `${roundCoord(lat)},${roundCoord(lng)}` : `${lat},${lng}`

const clean = (s: string | null | undefined) => (s && s.trim() ? s.trim() : null)

// "S2", "Tram 15", "Bus 32", "IR 36". `name` in the api is the train number (018274), useless here
export function lineLabel(j: RawJourney): string {
  const num = clean(j.number) ?? ""
  const cat = clean(j.category) ?? ""
  const withNum = (word: string) => (num ? `${word} ${num}` : word)
  switch (j.categoryCode) {
    case 9:
      return withNum("Tram")
    case 6:
      return withNum("Bus")
    case 4:
      return withNum("Boat")
    case 7:
      return withNum("Cableway")
    case 5:
      return `${cat || "S"}${num}`
    default:
      return [cat, num].filter(Boolean).join(" ") || "Train"
  }
}

function stopTime(c: RawCheckpoint, which: "departure" | "arrival"): StopTime | null {
  const ts = which === "departure" ? c.departureTimestamp : c.arrivalTimestamp
  if (!ts) return null
  return {
    name: clean(c.station?.name) ?? "",
    platform: clean(c.prognosis?.platform) ?? clean(c.platform), // prognosis = changed platform
    timeMs: ts * 1000,
    delayMin: typeof c.delay === "number" ? c.delay : null,
  }
}

function parseConnection(raw: RawConnection): Connection | null {
  const departMs = (raw.from?.departureTimestamp ?? 0) * 1000
  const arriveMs = (raw.to?.arrivalTimestamp ?? 0) * 1000
  if (!departMs || !arriveMs) return null

  const legs: Leg[] = []
  for (const s of raw.sections ?? []) {
    if (s.journey) {
      const from = stopTime(s.departure, "departure")
      const to = stopTime(s.arrival, "arrival")
      if (from && to) legs.push({ kind: "ride", line: lineLabel(s.journey), direction: clean(s.journey.to) ?? "", from, to })
    } else {
      // walk.duration can be missing, then use the section's own times
      const sec = s.walk?.duration ?? (s.arrival?.arrivalTimestamp ?? 0) - (s.departure?.departureTimestamp ?? 0)
      if (sec > 0) legs.push({ kind: "walk", minutes: Math.max(1, Math.round(sec / 60)) })
    }
  }

  const rides = legs.filter((l): l is Extract<Leg, { kind: "ride" }> => l.kind === "ride")
  const first = legs[0]
  const last = legs[legs.length - 1]
  return {
    id: `${departMs}-${arriveMs}-${rides.map((r) => r.line).join(",")}`,
    departMs,
    arriveMs,
    durationMin: Math.round((arriveMs - departMs) / 60_000),
    transfers: raw.transfers ?? Math.max(0, rides.length - 1),
    walkStartMin: first?.kind === "walk" ? first.minutes : 0,
    walkEndMin: legs.length > 1 && last?.kind === "walk" ? last.minutes : 0,
    lines: rides.map((r) => r.line),
    firstPlatform: rides[0]?.from.platform ?? null,
    departDelayMin: rides[0]?.from.delayMin ?? null,
    legs,
  }
}

// fetch json with a timeout. `signal` = caller wants to cancel (panel closed)
async function getJson(url: string, signal?: AbortSignal): Promise<unknown> {
  if (!navigator.onLine) throw new TransitError("offline")
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
  const cancel = () => ctrl.abort()
  signal?.addEventListener("abort", cancel)
  try {
    // no custom headers on purpose, the api docs ask for that (keeps CORS simple)
    const res = await fetch(url, { signal: ctrl.signal })
    if (res.status === 429) throw new TransitError("throttled")
    if (!res.ok) throw new TransitError("server", `HTTP ${res.status}`)
    try {
      return await res.json()
    } catch {
      throw new TransitError("bad-response")
    }
  } catch (err) {
    if (err instanceof TransitError) throw err
    if (signal?.aborted) throw new DOMException("cancelled", "AbortError")
    if (ctrl.signal.aborted) throw new TransitError("timeout")
    throw new TransitError(navigator.onLine ? "server" : "offline")
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener("abort", cancel)
  }
}

// ---------- cache (memory only, gone on reload) ----------

const cache = new Map<string, { at: number; value: unknown }>()

function cached<T>(key: string): T | undefined {
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.value as T
  cache.delete(key)
}

// ---------- public functions ----------

export interface ConnectionQuery {
  from: string // stop id or "lat,lng"
  to: string
  date?: string // YYYY-MM-DD, zurich. leave out = now
  time?: string // HH:MM
  arrive: boolean // date/time is the arrival time
  page: number // -10..10, 0 = first page
}

export async function fetchConnections(q: ConnectionQuery, opts: { signal?: AbortSignal; fresh?: boolean } = {}): Promise<Connection[]> {
  const key = ["c", q.from, q.to, q.date ?? "now", q.time ?? "now", q.arrive, q.page].join("|")
  if (!opts.fresh) {
    const hit = cached<Connection[]>(key)
    if (hit) return hit
  }

  const params = new URLSearchParams({ from: q.from, to: q.to, limit: "3" })
  if (q.date) params.set("date", q.date)
  if (q.time) params.set("time", q.time)
  if (q.arrive && q.date && q.time) params.set("isArrivalTime", "1")
  if (q.page) params.set("page", String(q.page))

  const data = (await getJson(`${API}/connections?${params}`, opts.signal)) as { connections?: RawConnection[] }
  if (!Array.isArray(data?.connections)) throw new TransitError("bad-response")
  const value = data.connections.map(parseConnection).filter((c): c is Connection => c !== null)
  cache.set(key, { at: Date.now(), value })
  return value
}

// /locations, cached. the docs say a result can be type "refine" (= ask again), those are skipped
async function locations(query: string, type: "station" | "poi" | "address" | "all", signal?: AbortSignal): Promise<RawLocation[]> {
  const key = `l|${type}|${query.toLowerCase()}`
  const hit = cached<RawLocation[]>(key)
  if (hit) return hit
  const params = new URLSearchParams({ query, type })
  const data = (await getJson(`${API}/locations?${params}`, signal)) as { stations?: RawLocation[] }
  if (!Array.isArray(data?.stations)) throw new TransitError("bad-response")
  const value = data.stations.filter((s) => s.type !== "refine" && clean(s.name))
  cache.set(key, { at: Date.now(), value })
  return value
}

export async function searchStops(query: string, signal?: AbortSignal): Promise<Stop[]> {
  const list = await locations(query, "station", signal)
  return list.filter((s) => clean(s.id)).map((s) => ({ id: clean(s.id)!, name: clean(s.name)! }))
}

// a place on the map: stop, address or point of interest (openstreetmap data, searched on their server)
export interface Place {
  id: string
  name: string
  lat: number
  lng: number
}

const toPlace = (s: RawLocation): Place | null => {
  const lat = s.coordinate?.x
  const lng = s.coordinate?.y
  if (typeof lat !== "number" || typeof lng !== "number") return null
  return { id: clean(s.id) ?? `${lat},${lng}`, name: clean(s.name)!, lat, lng }
}

// for typing in a search field: stops first, then addresses and places
export async function searchPlaces(query: string, signal?: AbortSignal): Promise<Place[]> {
  const list = await locations(query, "all", signal)
  return list.map(toPlace).filter((p): p is Place => p !== null)
}

// best single guess for a free text location like "Rote Fabrik, Zürich".
// with a number in it (house number, postcode) it's probably an address, so try that first.
// otherwise a place name first ("Seestrasse 395" once matched a petrol station called "Seestrasse")
export async function findPlace(text: string, signal?: AbortSignal): Promise<Place | null> {
  const order = /\d/.test(text) ? (["address", "poi", "station"] as const) : (["poi", "address", "station"] as const)
  for (const type of order) {
    const hit = (await locations(text, type, signal)).map(toPlace).find((p) => p !== null)
    if (hit) return hit
  }
  return null
}

// ---------- formatting ----------

export const formatDuration = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} min`)
export const formatChanges = (n: number) => (n === 0 ? "direct" : n === 1 ? "1 change" : `${n} changes`)
export const formatDelay = (min: number | null) => (min && min > 0 ? `+${min} min` : null)
