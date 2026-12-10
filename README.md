# Mapvent

My own small map for Zürich. Basically the parts of Google Maps I actually use, without the rest: a map, public transport directions, and the events I put in my calendar. No account, no ads, no Google.

Live: https://insightfulguy.github.io/mapvent/ (no install, no login)

## What it does

- **Map**: vector map with tilt and 3D buildings, "locate me", light and dark
- **Your calendar on the map**: share an event from your calendar app to Mapvent (Android, installed app) or import an `.ics` file. If it has a location, it becomes a pin. Location not found or wrong? Search for the place
- **Directions**: public transport inside the app (open data from transport.opendata.ch). Arrive on time or 5/10/15 min early, start from your location or any stop. 3 connections with lines, changes, walking time, platforms and delays
- **Upcoming**: your coming events in one list. Several on one day → route line + "fly through today"
- **Reminders** 30 min before your events (local notifications, while the app is open)
- **Sample events**: a switch for invented events, so the map isn't empty for someone trying it without their own calendar. Off by default
- Installable (PWA), opens instantly after the first visit, keyboard and screen-reader friendly, respects reduced motion

## Taps

| Task | Taps |
|---|---|
| Put a calendar event on the map | Calendar app: event → Share → ICS file → Mapvent |
| Directions to it | **2** (pin → How to get there) |
| See where you are | **1** (locate button) |
| Try it with sample events | **1** (Sample events) |

## Run it

```bash
npm install
npm run dev        # http://localhost:5173/mapvent/
npm run build      # checks events.json + TypeScript, then builds to dist/
npm run preview    # test the real build, incl. service worker and sharing
```

Deploys to GitHub Pages on every push to `main` (`.github/workflows/deploy.yml`).

Sharing from the calendar only works on the live site with the app installed (Android lists installed web apps in the share menu). Importing a file works everywhere.

## Privacy

- Calendar events stay in the browser (localStorage). "Clear my data" in the info sheet deletes them
- Your position is only used after you tap "locate me" or ask for directions, and never stored
- Sent to transport.opendata.ch: the location text of an imported event (to find it on the map), and for directions your start point (rounded to ~100 m) and the destination. Nothing before you tap

## Sample events

`public/data/events.json`, only loaded when the switch is on. All invented: names, venues, prices, accessibility. Pins sit at real public places. They're written for one week (`sampleAnchorWeek`) and the app copies them onto last, this and next week, so they never run out. `npm run check:data` checks the file (the build runs it too).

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

## Structure

```
public/sw.js              hand-written service worker (offline + receives shared calendar files)
public/manifest.webmanifest
public/data/events.json   sample events
scripts/check-events.mjs  checks events.json
src/styles/tokens.css     all colours, fonts, spacing (restyle here)
src/lib/                  plain logic: calendar files, transit api, time, storage, notifications
src/hooks/                React state: calendar, connections, location, permissions
src/components/           UI
docs/                     process notes
```

## Dependencies

React, React DOM, MapLibre GL. Dev: Vite, TypeScript, @vitejs/plugin-react, type definitions. Nothing else, the calendar reader and the transit client are written by hand.

## Credits

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, vector tiles from [OpenFreeMap](https://openfreemap.org) (no API key). Map library: [MapLibre GL JS](https://maplibre.org).

Timetable data: [opentransportdata.swiss](https://opentransportdata.swiss), via [transport.opendata.ch](https://transport.opendata.ch).
