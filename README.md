# Mapvent

**What can I do tonight near me?** A mobile-first web app that shows events in Zürich on a map, so finding something to do takes seconds instead of ten websites.

Live: https://insightfulguy.github.io/mapvent/ (no install, no login)

> **All events are demo data.** Event names, descriptions, venue names, prices and accessibility values are invented. Pins sit at real public places in Zürich only as general locations. Every event has `"sample": true`, and the app shows a "Demo data" label.

## What it does

- Map first, list as an alternative. Both show the same events, and filters stay when you switch
- Time: Now / Tonight / This weekend / pick a date. Past events are hidden
- Filters: Free, Near me (device location or pick an area), Music, Step-free
- Event details: time, place, price, accessibility, source link
- **How to get there**: public transport connections inside the app (open data from transport.opendata.ch, no Google, no account). Arrive on time or a few minutes early, start from your location, the "Near me" area or any stop
- **My evening**: plan 2–3 events, with gaps and overlaps shown
- **Your calendar**: share an event from your calendar app to Mapvent (Android, installed app) or import an `.ics` file. It shows up as its own pin with directions. The location text is looked up on transport.opendata.ch, everything else stays on the device
- **Saved venues**
- Reminders 30 min before planned events (local notifications, while the app is open)
- Installable (PWA), opens instantly after the first visit, the list works offline
- Light and dark mode, keyboard and screen-reader friendly, respects reduced motion

## Run it

```bash
npm install
npm run dev        # http://localhost:5173/mapvent/
npm run build      # checks events.json + TypeScript, then builds to dist/
npm run preview    # test the real build, incl. service worker
```

Deploys to GitHub Pages automatically on every push to `main` (`.github/workflows/deploy.yml`).

## Add or change events

Edit `public/data/events.json`, then run `npm run check:data`. The build runs this check too, so broken data never goes live.

```json
{
  "id": "open-stage-monday",
  "title": "Open Stage Monday",
  "category": "music",
  "start": "2026-11-30T20:00:00+01:00",
  "end": "2026-11-30T23:00:00+01:00",
  "venueId": "demo-stage-kreis4",
  "venueName": "Demo Stage Kreis 4",
  "coordinates": { "lat": 47.3757, "lng": 8.5258 },
  "price": 0,
  "accessibility": { "stepFree": true, "quiet": false, "notes": "" },
  "sourceUrl": null,
  "shortDescription": "Sign up at the door, three songs each.",
  "sample": true
}
```

- `category`: music, art, party, talk, sport, other
- `start` / `end`: ISO with offset (`+01:00` winter, `+02:00` summer)
- `price`: CHF, `0` = free
- `stepFree` / `quiet`: `true`, `false` or `null` (= unknown, never guess)
- `sourceUrl`: `null` or an `https://` link to the original event
- `sample`: `true` for demo events

**Rolling sample dates:** sample events are written for one week (`sampleAnchorWeek`). The app copies them onto last, this and next week, so the demo never looks empty. Real events (`"sample": false`) are never moved.

**Real data later:** `scripts/import-events.mjs` is a scaffold (TODOs only) for iCal/RSS feeds and Stadt Zürich open data. No scraping of commercial sites.

## Taps for the main tasks

| Task | Taps |
|---|---|
| Tonight's events near me | **2** (Near me → Allow). "Tonight" is the default |
| … without sharing location | **2** (Near me → pick area, shown if location is off) |
| Free music this weekend | **3** (This weekend → Free → Music) |
| Event details + connections | **2** (pin → How to get there) |
| Add an event to My evening | **2** from the map (pin → Add), **1** from the list (+) |
| Save a venue | **2** (pin → Save venue) |

## Structure

```
public/data/events.json   the events
public/sw.js              hand-written service worker
public/manifest.webmanifest
scripts/                  data check + import scaffold
src/styles/tokens.css     ALL colours, fonts, spacing (restyle here)
src/lib/                  plain logic: time windows, filters, storage, notifications…
src/hooks/                React state: plan, saved venues, location, permissions…
src/components/           UI
docs/                     process notes
```

## Dependencies

React, React DOM, MapLibre GL. Dev: Vite, TypeScript, @vitejs/plugin-react, and type definitions. No other libraries.

## Credits

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, vector tiles from [OpenFreeMap](https://openfreemap.org) (no API key). Map library: [MapLibre GL JS](https://maplibre.org).

Timetable data: [opentransportdata.swiss](https://opentransportdata.swiss), via [transport.opendata.ch](https://transport.opendata.ch). Your start point is rounded to ~100 m before it's sent, and nothing is sent until you tap "How to get there".
