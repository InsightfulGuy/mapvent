import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react"
import { BottomNav } from "./components/BottomNav"
import { BottomSheet } from "./components/BottomSheet"
import { CalendarDetail } from "./components/CalendarDetail"
import { CalendarSection } from "./components/CalendarSection"
import { DemoBadge } from "./components/DemoBadge"
import { EmptyState } from "./components/EmptyState"
import { EventDetail } from "./components/EventDetail"
import { FilterBar } from "./components/FilterBar"
import { Icon } from "./components/Icon"
import { InfoSheet } from "./components/InfoSheet"
import { InstallBanner } from "./components/InstallHint"
import ListView, { EventRow } from "./components/ListView"
import { LocationPicker } from "./components/LocationPicker"
import { NotificationExplainer } from "./components/NotificationExplainer"
import { PlanSheet } from "./components/PlanSheet"
import { ResultSummary } from "./components/ResultSummary"
import { SavedVenuesSheet } from "./components/SavedVenuesSheet"
import { TimeControl } from "./components/TimeControl"
import { Toast, ToastContext } from "./components/Toast"
import { useCalendar } from "./hooks/useCalendar"
import { useEvents } from "./hooks/useEvents"
import { looksLikeCalendar, type ImportResult } from "./lib/calendar"
import { GEO_MESSAGES, useGeolocation } from "./hooks/useGeolocation"
import { useInstallPrompt } from "./hooks/useInstallPrompt"
import { explainerDismissed, setExplainerDismissed, useNotificationPermission, useReminders } from "./hooks/useNotifications"
import { useNow } from "./hooks/useNow"
import { MAX_PLAN, usePlan } from "./hooks/usePlan"
import { useSavedVenues } from "./hooks/useSavedVenues"
import { useViewState } from "./hooks/useViewState"
import { applyFilters } from "./lib/filters"
import { AREAS, distanceM, OUTSIDE_CITY_M, ZURICH_CENTER } from "./lib/geo"
import { clearAll, readJSON, writeJSON } from "./lib/storage"
import { formatDay, formatTime, getWindow, zurichDate } from "./lib/time"
import type { FilterKey, LoadedEvent, TimeMode, UserLocation, View } from "./lib/types"

// maplibre is big, load it separately
const MapLibreView = lazy(() => import("./components/MapLibreView"))

type Sheet =
  | { type: "detail"; id: string }
  | { type: "venue"; ids: string[] }
  | { type: "evening" }
  | { type: "mine"; id: string } // one of your calendar events
  | { type: "saved" }
  | { type: "info" }
  | { type: "location"; message: string | null }
  | { type: "notify"; returnTo: Sheet | null }

const areaLocation = (a: (typeof AREAS)[number]): UserLocation => ({ source: "area", lat: a.lat, lng: a.lng, label: a.name, areaId: a.id })

function initialLocation(): UserLocation | null {
  const area = AREAS.find((a) => a.id === new URLSearchParams(window.location.search).get("area"))
  return area ? areaLocation(area) : null
}

export default function App() {
  const now = useNow()
  const { events, loading, error, hasSample, retry } = useEvents(now)
  const [location, setLocation] = useState<UserLocation | null>(initialLocation)
  const { state, setState } = useViewState(now, location)
  const [sheet, setSheet] = useState<Sheet | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  // keep the map mounted once shown
  const [mapMounted, setMapMounted] = useState(state.view === "map")

  const plan = usePlan()
  const saved = useSavedVenues()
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

  const window_ = useMemo(() => getWindow(state.time, now, state.date), [state.time, state.date, now])
  const result = useMemo(() => applyFilters(events, window_, state.filters, location, now), [events, window_, state.filters, location, now])
  const eventById = useMemo(() => new Map(events.map((e) => [e.id, e])), [events])
  const planEvents = useMemo(
    () => plan.ids.map((id) => eventById.get(id)).filter((e): e is LoadedEvent => !!e).sort((a, b) => a.startMs - b.startMs),
    [plan.ids, eventById],
  )
  const nearActive = state.filters.includes("near") && location !== null
  const planStops = useMemo(
    () => planEvents.map((e) => ({ id: e.id, title: e.title, lat: e.coordinates.lat, lng: e.coordinates.lng })),
    [planEvents],
  )

  // drop plan ids that don't exist anymore (sample dates moved)
  useEffect(() => {
    if (events.length === 0) return
    plan.ids.filter((id) => !eventById.has(id)).forEach(plan.remove)
  }, [events.length, eventById, plan.ids, plan.remove])

  useReminders(planEvents, permission, showToast)

  // calendar events with a place, not over yet -> pins
  const minePins = useMemo(
    () =>
      calendar.entries
        .filter((e) => e.coordinates && e.endMs > now.getTime())
        .map((e) => ({ id: e.id, title: e.title, when: `${formatDay(e.startMs)} ${formatTime(e.startMs)}`, lat: e.coordinates!.lat, lng: e.coordinates!.lng })),
    [calendar.entries, now],
  )

  const reportImport = (r: ImportResult) => {
    if (r.entries.length === 0) {
      showToast(r.skippedPast ? "Nothing upcoming in that file (only past events)." : "No events found in that file.")
      return
    }
    const one = r.entries.length === 1
    showToast(`${one ? "1 event" : `${r.entries.length} events`} added${r.notFound ? `, ${r.notFound} without a place on the map yet` : ""}.`)
    // a single event: open it right away
    setSheet(one ? { type: "mine", id: r.entries[0].id } : { type: "evening" })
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
    if (!new URLSearchParams(window.location.search).has("shared") || !("caches" in window)) return
    void (async () => {
      const inbox = await caches.open("share-inbox")
      const res = await inbox.match("shared")
      if (!res) return
      await inbox.delete("shared")
      await importText(await res.text())
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once on start
  }, [])

  const setFilters = (filters: FilterKey[]) => setState((s) => ({ ...s, filters }))
  const addFilter = (key: FilterKey) => setState((s) => (s.filters.includes(key) ? s : { ...s, filters: [...s.filters, key] }))
  const removeFilter = (key: FilterKey) => setFilters(state.filters.filter((f) => f !== key))
  const setTime = (time: TimeMode, date?: string) => setState((s) => ({ ...s, time, date: date ?? s.date }))
  const setView = (view: View) => {
    if (view === "map") setMapMounted(true)
    setState((s) => ({ ...s, view }))
  }

  const locate = async () => {
    const r = await geo.request()
    if (!r.ok) {
      setSheet({ type: "location", message: GEO_MESSAGES[r.reason] })
      return
    }
    if (distanceM(r.location, ZURICH_CENTER) > OUTSIDE_CITY_M) {
      setSheet({ type: "location", message: "You seem to be outside Zürich. Pick an area to see what's on there." })
      return
    }
    setLocation(r.location)
    addFilter("near")
    setSheet(null)
  }

  const toggleFilter = (key: FilterKey) => {
    if (state.filters.includes(key)) return removeFilter(key)
    if (key === "near" && !location) return void locate()
    addFilter(key)
  }

  const pickArea = (areaId: string) => {
    const area = AREAS.find((a) => a.id === areaId)
    if (!area) return
    setLocation(areaLocation(area))
    addFilter("near")
    setSheet(null)
  }

  const maybeAskNotifications = () => {
    if (permission === "default" && !explainerDismissed()) setSheet((cur) => ({ type: "notify", returnTo: cur }))
  }

  const togglePlan = (id: string) => {
    if (plan.has(id)) {
      plan.remove(id)
      showToast("Removed from My evening.")
      return
    }
    const r = plan.add(id)
    if (r === "full") showToast(`My evening is full (${MAX_PLAN} events). Remove one first.`)
    if (r === "added") {
      showToast(`Added to My evening (${plan.ids.length + 1}/${MAX_PLAN}).`)
      maybeAskNotifications()
    }
  }

  const toggleVenue = (e: LoadedEvent) => {
    const nowSaved = saved.toggle({ id: e.venueId, name: e.venueName })
    showToast(nowSaved ? `${e.venueName} saved.` : `${e.venueName} removed from saved venues.`)
    if (nowSaved) maybeAskNotifications()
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
    plan.clear()
    saved.clear()
    calendar.clear()
    showToast("Your saved data was cleared.")
  }

  const [py, pm, pd] = state.date.split("-").map(Number)
  const dateLabel = py ? formatDay(zurichDate(py, pm, pd, 12).getTime()) : "Date"
  const outOfDemoRange =
    hasSample && state.time === "date" && events.length > 0 && (window_.to < events[0].startMs || window_.from > events[events.length - 1].endMs)
  const fitKey = `${state.time}|${state.date}|${state.filters.join(",")}|${location?.lat},${location?.lng}`

  const detailEvent = sheet?.type === "detail" ? eventById.get(sheet.id) : undefined
  const detailItem = detailEvent ? result.items.find((i) => i.event.id === detailEvent.id) : undefined
  const venueItems = sheet?.type === "venue" ? result.items.filter((i) => sheet.ids.includes(i.event.id)) : []
  const selectedId = sheet?.type === "detail" ? sheet.id : null
  const mineEntry = sheet?.type === "mine" ? calendar.entries.find((e) => e.id === sheet.id) : undefined

  const empty = !loading && !error && result.items.length === 0
  const emptyState = <EmptyState state={state} onRemoveFilter={removeFilter} onTime={(t) => setTime(t)} outOfDemoRange={outOfDemoRange} />

  return (
    <ToastContext.Provider value={toast}>
    <div className="app">
      <a className="skip-link" href="#results">
        Skip to results
      </a>

      <header className="topbar">
        <h1 className="brand">Mapvent</h1>
        {hasSample && <DemoBadge onClick={() => setSheet({ type: "info" })} />}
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

      <section className="controls" aria-label="What and when">
        <ResultSummary
          count={result.items.length}
          state={state}
          dateLabel={dateLabel}
          location={location}
          unknownAccessHidden={result.unknownAccessHidden}
          onChangeLocation={() => setSheet({ type: "location", message: null })}
        />
        <FilterBar active={state.filters} locating={geo.status === "locating"} nearLabel={location?.source === "area" ? location.label.split(" (")[0] : "you"} onToggle={toggleFilter} />
        <TimeControl time={state.time} date={state.date} onChange={setTime} />
      </section>

      <main id="results" className="stage" tabIndex={-1}>
        {loading && <p className="stage__message">Loading events…</p>}
        {error && (
          <div className="stage__message" role="alert">
            <p>Events couldn't be loaded. {navigator.onLine ? "" : "You seem to be offline."}</p>
            <button type="button" className="btn btn--secondary" onClick={retry}>
              Try again
            </button>
          </div>
        )}

        {mapMounted && !error && (
          <Suspense fallback={<p className="stage__message">Loading map…</p>}>
            <MapLibreView
              items={result.items}
              mine={minePins}
              onSelectMine={(id) => setSheet({ type: "mine", id })}
              location={nearActive ? location : null}
              planIds={plan.ids}
              planStops={planStops}
              selectedId={selectedId}
              visible={state.view === "map"}
              fitKey={fitKey}
              onSelectVenue={selectVenue}
            />
          </Suspense>
        )}
        {state.view === "map" && empty && <div className="map-empty">{emptyState}</div>}

        {state.view === "list" && !loading && !error && (
          <div className="list-scroll">
            {empty ? (
              emptyState
            ) : (
              <ListView items={result.items} now={now} sortedByDistance={nearActive} planIds={plan.ids} onOpen={(id) => setSheet({ type: "detail", id })} onTogglePlan={togglePlan} />
            )}
          </div>
        )}
      </main>

      <BottomNav
        view={state.view}
        planCount={planEvents.length}
        savedCount={saved.venues.length}
        onView={setView}
        onEvening={() => setSheet({ type: "evening" })}
        onSaved={() => setSheet({ type: "saved" })}
      />

      <BottomSheet open={!!detailEvent} title={detailEvent?.title ?? ""} onClose={() => setSheet(null)}>
        {detailEvent && (
          <EventDetail
            key={detailEvent.id} // new event = fresh panel state
            event={detailEvent}
            now={now}
            distance={detailItem?.distance ?? (location && nearActive ? distanceM(location, detailEvent.coordinates) : undefined)}
            inPlan={plan.has(detailEvent.id)}
            venueSaved={saved.isSaved(detailEvent.venueId)}
            onTogglePlan={() => togglePlan(detailEvent.id)}
            onToggleVenue={() => toggleVenue(detailEvent)}
            location={location}
            locating={geo.status === "locating"}
            onLocate={geo.request}
          />
        )}
      </BottomSheet>

      <BottomSheet open={sheet?.type === "venue"} title={venueItems[0]?.event.venueName ?? "Events here"} onClose={() => setSheet(null)}>
        <ul className="event-list">
          {venueItems.map((item) => (
            <EventRow key={item.event.id} item={item} now={now} showDay inPlan={plan.has(item.event.id)} onOpen={(id) => setSheet({ type: "detail", id })} onTogglePlan={togglePlan} />
          ))}
        </ul>
      </BottomSheet>

      <BottomSheet open={sheet?.type === "evening"} title="My evening" onClose={() => setSheet(null)}>
        <PlanSheet
          events={planEvents}
          now={now}
          permission={permission}
          onOpen={(id) => setSheet({ type: "detail", id })}
          onRemove={plan.remove}
          onClear={plan.clear}
          onEnableNotifications={() => setSheet({ type: "notify", returnTo: { type: "evening" } })}
        />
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

      <BottomSheet open={sheet?.type === "saved"} title="Saved venues" onClose={() => setSheet(null)}>
        <SavedVenuesSheet
          venues={saved.venues}
          events={events}
          now={now}
          permission={permission}
          onOpen={(id) => setSheet({ type: "detail", id })}
          onRemove={(v) => saved.toggle(v)}
          onEnableNotifications={() => setSheet({ type: "notify", returnTo: { type: "saved" } })}
        />
      </BottomSheet>

      <BottomSheet open={sheet?.type === "location"} title="Near me" onClose={() => setSheet(null)}>
        <LocationPicker
          message={sheet?.type === "location" ? sheet.message : null}
          current={location}
          locating={geo.status === "locating"}
          onUseGps={() => void locate()}
          onPickArea={pickArea}
        />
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
