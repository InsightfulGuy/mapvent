// validates public/data/events.json, runs before build

import fs from "node:fs"

const FILE = new URL("../public/data/events.json", import.meta.url)
const CATEGORIES = ["music", "art", "party", "talk", "sport", "other"]
const errors = []

let data
try {
  data = JSON.parse(fs.readFileSync(FILE, "utf8"))
} catch (err) {
  console.error(`✗ events.json is not valid JSON: ${err.message}`)
  process.exit(1)
}

const isIsoWithOffset = (s) =>
  typeof s === "string" &&
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/.test(s) &&
  !Number.isNaN(Date.parse(s))
const isBoolOrNull = (v) => v === true || v === false || v === null

if (data.schemaVersion !== 1) errors.push("schemaVersion must be 1")
if (!Array.isArray(data.events)) errors.push("events must be an array")
if (data.sampleAnchorWeek !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(data.sampleAnchorWeek)) {
  errors.push("sampleAnchorWeek must look like 2026-11-30 (a Monday)")
}

const ids = new Set()
for (const [i, e] of (data.events ?? []).entries()) {
  const at = `events[${i}] (${e?.id ?? "no id"})`
  const need = (cond, msg) => cond || errors.push(`${at}: ${msg}`)

  need(typeof e.id === "string" && /^[a-z0-9-]+$/.test(e.id), "id: lowercase letters, numbers, dashes")
  need(!ids.has(e.id), "id is used twice")
  ids.add(e.id)
  need(typeof e.title === "string" && e.title.length > 0, "title is missing")
  need(CATEGORIES.includes(e.category), `category must be one of ${CATEGORIES.join(", ")}`)
  need(isIsoWithOffset(e.start), 'start must be ISO with offset, e.g. "2026-12-04T20:00:00+01:00"')
  need(isIsoWithOffset(e.end), "end must be ISO with offset")
  need(Date.parse(e.end) > Date.parse(e.start), "end must be after start")
  need(typeof e.venueId === "string" && /^[a-z0-9-]+$/.test(e.venueId), "venueId: lowercase, dashes")
  need(typeof e.venueName === "string" && e.venueName.length > 0, "venueName is missing")
  const c = e.coordinates
  // rough zurich bounds, catches swapped lat/lng
  need(c && c.lat > 47.3 && c.lat < 47.45 && c.lng > 8.44 && c.lng < 8.63, "coordinates must be inside Zürich ({ lat ≈ 47.37, lng ≈ 8.54 })")
  need(typeof e.price === "number" && e.price >= 0, "price must be a number ≥ 0 (0 = free)")
  const a = e.accessibility
  need(a && isBoolOrNull(a.stepFree) && isBoolOrNull(a.quiet) && typeof a.notes === "string", "accessibility needs stepFree, quiet (true/false/null) and notes (string)")
  need(e.sourceUrl === null || (typeof e.sourceUrl === "string" && e.sourceUrl.startsWith("https://")), "sourceUrl must be null or an https:// link")
  need(typeof e.shortDescription === "string", "shortDescription is missing")
  need(typeof e.sample === "boolean", "sample must be true or false")
}

if (errors.length) {
  console.error(`✗ events.json has ${errors.length} problem(s):`)
  for (const msg of errors) console.error("  - " + msg)
  process.exit(1)
}
const sampleCount = data.events.filter((e) => e.sample).length
console.log(`✓ events.json OK: ${data.events.length} events (${sampleCount} sample)`)
