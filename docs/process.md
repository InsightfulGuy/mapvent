# Process notes

## v1 decisions

**Demo dates roll with the week.**
People might open the link weeks after I built it, fixed dates would show an empty app. Sample events are written for one week and shifted onto last/this/next week at load time (same weekday and time, also across summer/winter time). Real events are never shifted.

**Invented venues at real public places.**
Didn't want to make up facts about real venues (accessibility, prices). But if every accessibility value is unknown, the step-free filter shows nothing. So venue names are obviously fake ("Demo Stage Kreis 4"), pins sit at public squares, and the accessibility values say "Demo value".

**Unknown is not no.**
Step-free only shows events that are known to be step-free, and says how many were hidden because access is unknown.

**Explain before asking for notifications.**
The browser prompt is basically one-shot. A short screen comes first, only after adding an event or saving a venue, with a "Not now" that doesn't use up the browser prompt.

**Local notifications only.**
Phones pause timers in background tabs, so reminders only really work while the app is open. The UI says so. Real background reminders would need Web Push + a server (started in `src/lib/push.ts`, not active).

**One pin colour, icons for categories.**
Calmer map and doesn't depend on colour (colour blindness, dark mode).

**One pin per venue.**
Two events at the same place stacked exactly on top of each other. Now it's one pin with a number.

**Directions in the app, from open data.**
"How to get there" used to open Google Maps, which throws you out of the app. Now connections come from transport.opendata.ch (Swiss open timetable data, no key, no account). Start = your location if you already used Near me, else the picked area, else a stop search. Nothing goes to the API before the tap, GPS gets rounded to ~100 m, and the panel says "Leaving now" if the event already started. The Google link is still in the code (`SHOW_EXTERNAL_DIRECTIONS`) but off.

**Calendar events on the map, without a server.**
A web app can't read the phone's calendar, and Google Calendar feeds can't be fetched from a browser (no CORS header, checked). So events come in by sharing: Samsung Calendar → Share → ICS file → Mapvent (Android share target, the service worker parks the file and the app picks it up), or by importing a file. The location text gets looked up (address first if it has a number in it, after "Seestrasse 395" first matched a petrol station). If nothing is found, you search for the place yourself.

**Renamed to Mapvent.**
It's turning more into a map app with events on the side than an events list, so "Zuri Tonight" didn't fit anymore.

**Found while testing:**
- Sport icon (ball with a band) looked like a no entry sign → dumbbell
- On a 390px phone the 4th filter chip got cut off → icons hide on narrow screens
- Focus got lost after closing a sheet with Esc because pins were redrawn → pins update in place now
- "Now" was empty on weekday mornings → swapped some evening events for daytime ones

## TODO
- test with ~5 people, note where they get stuck
- reflection
