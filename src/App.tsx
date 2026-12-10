// mapvent: my own map. the map, directions, my calendar events. sample events behind a switch

import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react"
import { BottomNav } from "./components/BottomNav"
import { BottomSheet } from "./components/BottomSheet"
import { CalendarDetail } from "./components/CalendarDetail"
import { CalendarSection } from "./components/CalendarSection"
import { DemoBadge } from "./components/DemoBadge"
import { EventDetail } from "./components/EventDetail"
import { Icon } from "./components/Icon"
import { InfoSheet } from "./components/InfoSheet"
import { InstallBanner } from "./components/InstallHint"
import { NotificationExplainer } from "./components/NotificationExplainer"
import { Toast, ToastContext } from "./components/Toast"
import { VenueEvents } from "./components/VenueEvents"
import { useCalendar } from "./hooks/useCalendar"
import { useEvents } from "./hooks/useEvents"
import { GEO_MESSAGES, useGeolocation } from "./hooks/useGeolocation"
import { useInstallPrompt } from "./hooks/useInstallPrompt"
import { explainerDismissed, setExplainerDismissed, useNotificationPermission, useReminders } from "./hooks/useNotifications"
import { useNow } from "./hooks/useNow"
import { looksLikeCalendar, type ImportResult } from "./lib/calendar"
import { upcomingSamples } from "./lib/samples"
import { clearAll, readJSON, writeJSON } from "./lib/storage"
import { formatDay, formatTime, toDateKey } from "./lib/time"
import type { UserLocation } from "./lib/types"

// maplibre is big, load it separately
const MapLibreView = lazy(() => import("./components/MapLibreView"))

type Sheet =
  | { type: "detail"; id: string } // a sample event
  | { type: "venue"; ids: string[] } // several sample events at one pin
  | { type: "upcoming" }
  | { type: "mine"; id: string } // one of your calendar events
  | { type: "info" }
  | { type: "notify"; returnTo: Sheet | null }

export default function App() {
  const now = useNow()
  const [samplesOn, setSamplesOn] = useState(() => readJSON<boolean>("showSamples", false))
  const { events, error: samplesError, hasSample, retry } = useEvents(now, samplesOn)
  const [location, setLocation] = useState<UserLocation | null>(null) // memory only
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  const calendar = useCalendar()
  const geo = useGeolocation()
  const { permission, request: requestNotifications } = useNotificationPermission()
  const install = useInstallPrompt()
  const [showInstallBanner, setShowInstallBanner] = useState(false)

  const showToast = useCallback((message: string) => setToast(message), [])
  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 5000)
    return () => window.clearTimeout(id)
  }, [toast])

  // install hint from 2nd visit
  useEffect(() => {
    const visits = readJSON<number>("visits", 0) + 1
    writeJSON("visits", visits)
    if (visits >= 2 && !readJSON<boolean>("installDismissed", false)) setShowInstallBanner(true)
  }, [])

  useEffect(() => {
    if (samplesError) showToast("Sample events couldn't be loaded.")
  }, [samplesError, showToast])

  // ---- sample events ----
  const samples = useMemo(() => (samplesOn ? upcomingSamples(events, now) : []), [samplesOn, events, now])
  const eventById = useMemo(() => new Map(events.map((e) => [e.id, e])), [events])

  const toggleSamples = () => {
    const next = !samplesOn
    setSamplesOn(next)
    writeJSON("showSamples", next)
    if (samplesError) retry()
    showToast(next ? "Sample events on. They're invented, to try the app." : "Sample events off.")
  }

  // ---- your calendar ----
  const nowMs = now.getTime()
  const upcoming = useMemo(() => calendar.entries.filter((e) => e.endMs > nowMs), [calendar.entries, nowMs])
  const placed = useMemo(() => upcoming.filter((e) => e.coordinates), [upcoming])

  const minePins = useMemo(
    () => placed.map((e) => ({ id: e.id, title: e.title, when: `${formatDay(e.startMs)} ${formatTime(e.startMs)}`, lat: e.coordinates!.lat, lng: e.coordinates!.lng })),
    [placed],
  )
  // today's own events with a place, in order: route line + "fly through today"
  const todayKey = toDateKey(now)
  const todayStops = useMemo(
    () => placed.filter((e) => toDateKey(new Date(e.startMs)) === todayKey).map((e) => ({ id: e.id, title: e.title, lat: e.coordinates!.lat, lng: e.coordinates!.lng })),
    [placed, todayKey],
  )

  useReminders(placed, permission, showToast)

  const maybeAskNotifications = () => {
    if (permission === "default" && !explainerDismissed()) setSheet((cur) => ({ type: "notify", returnTo: cur }))
  }

  const reportImport = (r: ImportResult) => {
    if (r.entries.length === 0) {
      showToast(r.skippedPast ? "Nothing upcoming in that file (only past events)." : "No events found in that file.")
      return
    }
    const one = r.entries.length === 1
    showToast(`${one ? "1 event" : `${r.entries.length} events`} added${r.notFound ? `, ${r.notFound} without a place on the map yet` : ""}.`)
    // a single event: open it right away
    setSheet(one ? { type: "mine", id: r.entries[0].id } : { type: "upcoming" })
    maybeAskNotifications()
  }

  const importText = async (text: string) => {
    if (!looksLikeCalendar(text)) {
      showToast("That wasn't a calendar event. In your calendar app, share it as an ICS file.")
      return
    }
    try {
      reportImport(await calendar.importText(text))
    } catch {
      showToast("The calendar file couldn't be read.")
    }
  }

  // shared from another app (android share -> mapvent): sw.js parked it in the "share-inbox" cache
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (!params.has("shared")) return
    window.history.replaceState(null, "", window.location.pathname) // reload shouldn't import again
    if (!("caches" in window)) return
    void (async () => {
      const inbox = await caches.open("share-inbox")
      const res = await inbox.match("shared")
      if (!res) return
      await inbox.delete("shared")
      await importText(await res.text())
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once on start
  }, [])

  // ---- location: only after a tap ----
  const locate = async () => {
    const r = await geo.request()
    if (r.ok) setLocation(r.location)
    else showToast(GEO_MESSAGES[r.reason])
  }

  const answerExplainer = async (yes: boolean) => {
    const returnTo = sheet?.type === "notify" ? sheet.returnTo : null
    if (yes) {
      const result = await requestNotifications()
      if (result === "granted") showToast("Reminders are on.")
      else if (result === "denied") showToast("Reminders are blocked. You can change this in your browser settings.")
      else if (result === "unsupported") showToast("Notifications aren't supported here. Reminders show inside the app.")
    } else {
      setExplainerDismissed()
    }
    setSheet(returnTo)
  }

  const selectVenue = (ids: string[]) => setSheet(ids.length === 1 ? { type: "detail", id: ids[0] } : { type: "venue", ids })

  const clearData = () => {
    clearAll()
    calendar.clear()
    setSamplesOn(false)
    showToast("Your saved data was cleared.")
  }

  const detailEvent = sheet?.type === "detail" ? eventById.get(sheet.id) : undefined
  const venueItems = sheet?.type === "venue" ? samples.filter((i) => sheet.ids.includes(i.event.id)) : []
  const mineEntry = sheet?.type === "mine" ? calendar.entries.find((e) => e.id === sheet.id) : undefined
  const selectedId = sheet?.type === "detail" ? sheet.id : null
  const fitKey = `${samplesOn && samples.length > 0}|${minePins.length}`

  return (
    <ToastContext.Provider value={toast}>
      <div className="app">
        <a className="skip-link" href="#map">
          Skip to map
        </a>

        <header className="topbar">
          <h1 className="brand">Mapvent</h1>
          {samplesOn && hasSample && <DemoBadge onClick={() => setSheet({ type: "info" })} />}
          <button type="button" className="icon-btn topbar__info" onClick={() => setSheet({ type: "info" })} aria-label="About, privacy and settings">
            <Icon name="info" />
          </button>
        </header>

        {showInstallBanner && !install.installed && (
          <InstallBanner
            canPrompt={install.canPrompt}
            onInstall={() => void install.prompt()}
            onDismiss={() => {
              writeJSON("installDismissed", true)
              setShowInstallBanner(false)
            }}
          />
        )}

        <main id="map" className="stage" tabIndex={-1}>
          <Suspense fallback={<p className="stage__message">Loading map…</p>}>
            <MapLibreView
              items={samples}
              mine={minePins}
              onSelectMine={(id) => setSheet({ type: "mine", id })}
              location={location}
              locating={geo.status === "locating"}
              onLocate={() => void locate()}
              todayStops={todayStops}
              selectedId={selectedId}
              fitKey={fitKey}
              onSelectVenue={selectVenue}
            />
          </Suspense>
        </main>

        <BottomNav upcomingCount={upcoming.length} samplesOn={samplesOn} onUpcoming={() => setSheet({ type: "upcoming" })} onToggleSamples={toggleSamples} />

        <BottomSheet open={sheet?.type === "upcoming"} title="Upcoming" onClose={() => setSheet(null)}>
          <CalendarSection
            entries={calendar.entries}
            now={now}
            importing={calendar.importing}
            onImportFile={(file) => void file.text().then(importText)}
            onOpen={(id) => setSheet({ type: "mine", id })}
            onRemove={calendar.remove}
          />
        </BottomSheet>

        <BottomSheet open={!!mineEntry} title={mineEntry?.title ?? ""} onClose={() => setSheet(null)}>
          {mineEntry && (
            <CalendarDetail
              key={mineEntry.id}
              entry={mineEntry}
              now={now}
              location={location}
              locating={geo.status === "locating"}
              onLocate={geo.request}
              onSetPlace={(p) => calendar.setPlace(mineEntry.id, p)}
              onRemove={() => {
                calendar.remove(mineEntry.id)
                setSheet(null)
                showToast("Removed from Mapvent. It's still in your calendar.")
              }}
            />
          )}
        </BottomSheet>

        <BottomSheet open={!!detailEvent} title={detailEvent?.title ?? ""} onClose={() => setSheet(null)}>
          {detailEvent && (
            <EventDetail
              key={detailEvent.id} // new event = fresh panel state
              event={detailEvent}
              now={now}
              location={location}
              locating={geo.status === "locating"}
              onLocate={geo.request}
            />
          )}
        </BottomSheet>

        <BottomSheet open={sheet?.type === "venue"} title={venueItems[0]?.event.venueName ?? "Events here"} onClose={() => setSheet(null)}>
          <VenueEvents items={venueItems} now={now} onOpen={(id) => setSheet({ type: "detail", id })} />
        </BottomSheet>

        <BottomSheet open={sheet?.type === "notify"} title="Reminders" onClose={() => void answerExplainer(false)}>
          <NotificationExplainer onYes={() => void answerExplainer(true)} onNotNow={() => void answerExplainer(false)} />
        </BottomSheet>

        <BottomSheet open={sheet?.type === "info"} title="About Mapvent" onClose={() => setSheet(null)}>
          <InfoSheet
            permission={permission}
            canPrompt={install.canPrompt}
            installed={install.installed}
            onInstall={() => void install.prompt()}
            onEnableNotifications={() => setSheet({ type: "notify", returnTo: { type: "info" } })}
            onClearData={clearData}
          />
        </BottomSheet>

        {sheet === null && <Toast message={toast} />}
      </div>
    </ToastContext.Provider>
  )
}
