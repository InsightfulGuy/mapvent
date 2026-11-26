// not done yet. idea: import from open feeds (ical/rss/open data) into events.json
// no scraping, check licences, unknown accessibility stays null

/** @typedef {import("../src/lib/types").EventItem} EventItem */

// TODO sources
const SOURCES = [
  // { type: "ical", venueId: "TODO", venueName: "TODO", url: "TODO", coordinates: { lat: 0, lng: 0 } },
  // { type: "rss",  venueId: "TODO", venueName: "TODO", url: "TODO", coordinates: { lat: 0, lng: 0 } },
  // { type: "stadt-zuerich-open-data", dataset: "TODO" },
]

// TODO ical. watch TZID, all-day events, RRULE
/** @returns {Promise<EventItem[]>} */
async function importIcal(_source) {
  return []
}

// TODO rss. often no end time, maybe start + 2h
/** @returns {Promise<EventItem[]>} */
async function importRss(_source) {
  return []
}

// TODO data.stadt-zuerich.ch
/** @returns {Promise<EventItem[]>} */
async function importStadtZuerich(_source) {
  return []
}

async function main() {
  /** @type {EventItem[]} */
  const imported = []
  for (const source of SOURCES) {
    if (source.type === "ical") imported.push(...(await importIcal(source)))
    if (source.type === "rss") imported.push(...(await importRss(source)))
    if (source.type === "stadt-zuerich-open-data") imported.push(...(await importStadtZuerich(source)))
  }

  // TODO merge into events.json (sample: false, dedupe by id, drop old ones)
  console.log(`Import scaffold: ${SOURCES.length} sources configured, ${imported.length} events imported. Nothing written.`)
}

main()
