# Process notes

## v2: Mapvent, my own map

**From events app to my own map.**
Using it myself, I mostly opened it for the map and the directions, not for browsing events. So it turned into what I wanted from the start: the few parts of Google Maps I use, without the rest. Cut: the planner, list view, filters, time switch, "Near me" areas, saved venues. Kept: map, directions, my calendar events.

**Sample events behind a switch.**
Problem: someone opening the link (e.g. from my portfolio) has no calendar events of their own, so the map would be empty. Removing the samples completely would bring back the empty-app problem from v1, keeping them on would be clutter for me. So they're behind a "Sample events" switch, off by default, and only loaded when switched on.

**Directions in the app, from open data.**
"How to get there" used to open Google Maps, which throws you out of the app. Now connections come from transport.opendata.ch (Swiss open timetable data, no key, no account). Start = your position if you tapped "locate me", else a stop search. Nothing goes to the API before the tap, GPS gets rounded to ~100 m, and the panel says "Leaving now" if the event already started. The Google link is still in the code (`SHOW_EXTERNAL_DIRECTIONS`) but off.

**Calendar events on the map, without a server.**
A web app can't read the phone's calendar, and Google Calendar feeds can't be fetched from a browser (no CORS header, checked). So events come in by sharing: Samsung Calendar → Share → ICS file → Mapvent (Android share target, the service worker parks the file and the app picks it up), or by importing a file. The location text gets looked up (address first if it has a number in it, after "Seestrasse 395" first matched a petrol station). If nothing is found, you search for the place yourself.

**3D map instead of Leaflet.**
Switched to MapLibre with OpenFreeMap tiles: tilt, 3D buildings, flying between places. No API key either. Two bugs on the way: the map was 0 px tall (MapLibre's css overrode mine) and its worker file got lost in the Vite build.

**Bottom bar jumping on phones.**
The page could still scroll a little, which made the browser's address bar show/hide and resize the whole app. Now the page never scrolls, only the sheets inside it.

**Renamed to Mapvent.**
It wasn't about "tonight" anymore.

## v1: Zuri Tonight, an events app

**Demo dates roll with the week.**
People might open the link weeks after I built it, fixed dates would show an empty app. Sample events are written for one week and shifted onto last/this/next week at load time (same weekday and time, also across summer/winter time).

**Invented venues at real public places.**
Didn't want to make up facts about real venues (accessibility, prices). So venue names are obviously fake ("Demo Stage Kreis 4"), pins sit at public squares, and the accessibility values say "Demo value".

**Unknown is not no.**
The step-free filter only showed events known to be step-free, and said how many were hidden because access was unknown.

**Explain before asking for notifications.**
The browser prompt is basically one-shot. A short screen comes first, only after a meaningful action, with a "Not now" that doesn't use up the browser prompt. (Still like this in v2, after importing an event.)

**Local notifications only.**
Phones pause timers in background tabs, so reminders only really work while the app is open. The UI says so. Real background reminders would need Web Push and a server.

**One pin colour, icons for categories. One pin per venue.**
Calmer map that doesn't depend on colour. Two events at the same place became one pin with a number.

**Found while testing:**
- Sport icon (ball with a band) looked like a no entry sign → dumbbell
- On a 390px phone the 4th filter chip got cut off → icons hid on narrow screens
- Focus got lost after closing a sheet with Esc because pins were redrawn → pins update in place (still true in v2)
- "Now" was empty on weekday mornings → swapped some evening events for daytime ones

## TODO
- next: search ("Where to?") and directions to any place, saved places (home, work), swipe pages
- test with ~5 people, note where they get stuck
- reflection
