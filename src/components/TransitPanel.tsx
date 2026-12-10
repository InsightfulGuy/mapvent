// "how to get there" inside the event sheet: public transport connections, no external app.
// nothing is sent until this panel is opened (it only mounts after the tap)

import { useId, useState } from "react"
import { useConnections, type ConnectionsState } from "../hooks/useConnections"
import type { GeoResult } from "../hooks/useGeolocation"
import { SHOW_EXTERNAL_DIRECTIONS, transitDirectionsUrl } from "../lib/directions"
import { readJSON, writeJSON } from "../lib/storage"
import { formatTime } from "../lib/time"
import {
  ATTRIBUTION,
  coordQuery,
  formatChanges,
  formatDelay,
  formatDuration,
  type Connection,
  type Leg,
  type Stop,
  type TransitErrorKind,
} from "../lib/transit"
import type { UserLocation } from "../lib/types"
import { Icon } from "./Icon"
import { StopSearch } from "./StopSearch"

interface Start {
  kind: "gps" | "area" | "stop"
  label: string
  query: string // what the api gets: rounded "lat,lng" or a stop id
}

// the start someone chose here, kept for this visit so the next event doesn't ask again.
// memory only: never in storage or the url
let rememberedStart: Start | null = null

const fromLocation = (l: UserLocation): Start => ({
  kind: l.source === "gps" ? "gps" : "area",
  label: l.source === "gps" ? "your location" : l.label,
  query: coordQuery(l.lat, l.lng), // rounded to ~100 m
})
const fromStop = (s: Stop): Start => ({ kind: "stop", label: s.name, query: s.id })

const SOON_MS = 15 * 60_000
const EARLY_OPTIONS = [0, 5, 10, 15]

const GEO_TEXT: Record<Exclude<GeoResult, { ok: true }>["reason"], string> = {
  denied: "Location access is off for this site. Search for a stop instead.",
  unavailable: "Your location couldn't be found. Search for a stop instead.",
  timeout: "Finding your location took too long. Search for a stop instead.",
  unsupported: "This browser can't share a location. Search for a stop instead.",
}

const ERROR_TEXT: Record<TransitErrorKind, string> = {
  offline: "You're offline. Connections need an internet connection.",
  timeout: "The timetable took too long to answer.",
  throttled: "The timetable service is busy right now. Wait a moment, then try again.",
  server: "Connections couldn't be loaded right now.",
  "bad-response": "The timetable sent something unexpected.",
}

// anything with a place and a time: a demo event or one from your calendar
export interface Destination {
  startMs: number
  endMs: number
  venueName: string
  coordinates: { lat: number; lng: number }
}

interface Props {
  event: Destination
  now: Date
  location: UserLocation | null // if you tapped "locate me" before
  locating: boolean
  onLocate: () => Promise<GeoResult>
}

export function TransitPanel({ event: e, now, location, locating, onLocate }: Props) {
  const headingId = useId()
  const earlyId = useId()
  // start: what was chosen here before, else your located position, else ask
  const [start, setStart] = useState<Start | null>(() => rememberedStart ?? (location ? fromLocation(location) : null))
  const [editing, setEditing] = useState(false)
  const [geoText, setGeoText] = useState<string | null>(null)
  const [earlyMin, setEarlyMin] = useState(() => readJSON<number>("arriveEarlyMin", 5))

  const nowMs = now.getTime()
  const over = e.endMs <= nowMs
  const running = e.startMs <= nowMs
  // running, starting within 15 min, or the "arrive early" time already passed -> just leave now
  const leaveNow = e.startMs - nowMs < SOON_MS || e.startMs - earlyMin * 60_000 <= nowMs
  const arriveByMs = leaveNow ? null : e.startMs - earlyMin * 60_000

  const conn = useConnections(start && !over ? { from: start.query, to: coordQuery(e.coordinates.lat, e.coordinates.lng, false), arriveByMs } : null)

  const choose = (s: Start) => {
    rememberedStart = s
    setStart(s)
    setEditing(false)
    setGeoText(null)
  }

  const locateMe = async () => {
    setGeoText(null)
    const r = await onLocate()
    if (r.ok) choose(fromLocation(r.location))
    else setGeoText(GEO_TEXT[r.reason])
  }

  const changeEarly = (m: number) => {
    setEarlyMin(m)
    writeJSON("arriveEarlyMin", m) // a preference, not a location
  }

  return (
    <section className="transit" aria-labelledby={headingId}>
      <h3 id={headingId} className="section-title">
        Public transport
      </h3>

      {over ? (
        <p className="muted">This event is already over.</p>
      ) : (
        <>
          <div className="transit__row">
            <span>
              <span className="muted">From </span>
              <strong>{start ? start.label : "…"}</strong>
            </span>
            {start && (
              <button type="button" className="link-btn" aria-expanded={editing} onClick={() => setEditing((v) => !v)}>
                {editing ? "Cancel" : "Change"}
              </button>
            )}
          </div>

          {(editing || !start) && (
            <div className="transit__start">
              {!start && <p>Where are you starting from?</p>}
              <button type="button" className="btn btn--secondary" onClick={() => void locateMe()} disabled={locating}>
                <Icon name="location" />
                {locating ? "Locating…" : "Use my location"}
              </button>
              {geoText && (
                <p className="detail__note" role="alert">
                  {geoText}
                </p>
              )}
              <StopSearch onPick={(s) => choose(fromStop(s))} />
            </div>
          )}

          <div className="transit__row">
            {leaveNow ? (
              <span>Leaving now: the event {running ? "is already running" : "starts soon"}.</span>
            ) : (
              <>
                <label htmlFor={earlyId} className="muted">
                  Arrive
                </label>
                <select id={earlyId} className="select" value={earlyMin} onChange={(ev) => changeEarly(Number(ev.target.value))}>
                  {EARLY_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      {m === 0 ? `on time (${formatTime(e.startMs)})` : `${m} min early (${formatTime(e.startMs - m * 60_000)})`}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>

          {start && !editing && <Results conn={conn} venueName={e.venueName} onChangeStart={() => setEditing(true)} />}
        </>
      )}

      <p className="transit__credit">
        <a href={ATTRIBUTION.url} target="_blank" rel="noopener noreferrer">
          {ATTRIBUTION.text}
        </a>
      </p>
      {SHOW_EXTERNAL_DIRECTIONS && (
        <a className="transit__external" href={transitDirectionsUrl(e.coordinates)} target="_blank" rel="noopener noreferrer">
          Open in another app <Icon name="external" size={16} />
        </a>
      )}
    </section>
  )
}

function Results({ conn, venueName, onChangeStart }: { conn: ReturnType<typeof useConnections>; venueName: string; onChangeStart: () => void }) {
  const { state } = conn
  return (
    <>
      {/* always mounted, so screen readers hear the change */}
      <p className="transit__status" role="status">
        {statusText(state)}
      </p>

      {state.status === "error" && (
        <div className="transit__problem" role="alert">
          <p>{ERROR_TEXT[state.kind]}</p>
          <div className="transit__buttons">
            <button type="button" className="btn btn--secondary btn--small" onClick={conn.retry}>
              Try again
            </button>
            <button type="button" className="btn btn--ghost btn--small" onClick={onChangeStart}>
              Change start
            </button>
          </div>
        </div>
      )}

      {state.status === "ok" && state.connections.length === 0 && (
        <div className="transit__problem">
          <p>No connections found around this time.</p>
          <div className="transit__buttons">
            <button type="button" className="btn btn--secondary btn--small" onClick={conn.later}>
              Try later ones
            </button>
            <button type="button" className="btn btn--ghost btn--small" onClick={onChangeStart}>
              Change start
            </button>
          </div>
        </div>
      )}

      {state.status === "ok" && state.connections.length > 0 && (
        <>
          <ol className="trips">
            {state.connections.map((c) => (
              <TripItem key={c.id} c={c} venueName={venueName} />
            ))}
          </ol>
          <div className="transit__buttons">
            <button type="button" className="btn btn--ghost btn--small" onClick={conn.earlier} disabled={conn.page <= -10}>
              Earlier
            </button>
            <button type="button" className="btn btn--ghost btn--small" onClick={conn.later} disabled={conn.page >= 10}>
              Later
            </button>
            <button type="button" className="btn btn--ghost btn--small" onClick={conn.refresh} disabled={conn.cooling}>
              {conn.cooling ? "Updated" : "Refresh"}
            </button>
          </div>
        </>
      )}
    </>
  )
}

function statusText(s: ConnectionsState): string {
  if (s.status === "loading") return "Finding connections…"
  if (s.status === "ok" && s.connections.length > 0) return `${s.connections.length} connections`
  return ""
}

const spokenDuration = (min: number) =>
  min < 60 ? `${min} minutes` : `${Math.floor(min / 60)} hour${min >= 120 ? "s" : ""} ${min % 60} minutes`

function TripItem({ c, venueName }: { c: Connection; venueName: string }) {
  const [open, setOpen] = useState(false)
  const legsId = useId()
  const walkOnly = c.lines.length === 0
  const delay = formatDelay(c.departDelayMin)

  // one sentence for screen readers, e.g. "Leave 19:22, arrive 19:51, 29 minutes, 1 change, S9 then Tram 4"
  const summary = [
    `Leave ${formatTime(c.departMs)}`,
    `arrive ${formatTime(c.arriveMs)}`,
    spokenDuration(c.durationMin),
    walkOnly ? "walk only" : formatChanges(c.transfers),
    walkOnly ? null : c.lines.join(" then "),
    delay ? `departs ${delay} late` : null,
  ]
    .filter(Boolean)
    .join(", ")

  const extra = [
    c.walkStartMin ? `walk ${c.walkStartMin} min` : null,
    c.firstPlatform ? `pl. ${c.firstPlatform}` : null,
    delay ? `${delay} late` : null,
  ].filter(Boolean)

  return (
    <li className="trip">
      <button type="button" className="trip__head" aria-expanded={open} aria-controls={legsId} aria-label={summary} onClick={() => setOpen((v) => !v)}>
        <span className="trip__times">
          {formatTime(c.departMs)} → {formatTime(c.arriveMs)}
        </span>
        <span className="trip__meta">
          {formatDuration(c.durationMin)} · {walkOnly ? "walk only" : formatChanges(c.transfers)}
        </span>
        {!walkOnly && (
          <span className="trip__lines">
            {c.lines.map((l, i) => (
              <span key={i} className="line-badge">
                {l}
              </span>
            ))}
          </span>
        )}
        {extra.length > 0 && <span className="trip__extra">{extra.join(" · ")}</span>}
        <span className="trip__chevron">
          <Icon name="chevron" />
        </span>
      </button>
      <ol id={legsId} className="legs" hidden={!open}>
        {c.legs.map((leg, i) => (
          <LegItem key={i} leg={leg} next={c.legs[i + 1]} isLast={i === c.legs.length - 1} venueName={venueName} />
        ))}
      </ol>
    </li>
  )
}

function LegItem({ leg, next, isLast, venueName }: { leg: Leg; next?: Leg; isLast: boolean; venueName: string }) {
  if (leg.kind === "walk") {
    const target = isLast ? venueName : next?.kind === "ride" ? next.from.name : "the next stop"
    return (
      <li className="leg leg--walk">
        Walk {leg.minutes} min to {target}
      </li>
    )
  }
  return (
    <li className="leg leg--ride">
      <p className="leg__line">
        <span className="line-badge">{leg.line}</span>
        {leg.direction && <span className="muted"> towards {leg.direction}</span>}
      </p>
      <p>
        <strong>{formatTime(leg.from.timeMs)}</strong> {leg.from.name}
        {leg.from.platform && `, pl. ${leg.from.platform}`}
        {formatDelay(leg.from.delayMin) && <span className="leg__delay"> ({formatDelay(leg.from.delayMin)})</span>}
      </p>
      <p>
        <strong>{formatTime(leg.to.timeMs)}</strong> {leg.to.name}
        {leg.to.platform && `, pl. ${leg.to.platform}`}
        {formatDelay(leg.to.delayMin) && <span className="leg__delay"> ({formatDelay(leg.to.delayMin)})</span>}
      </p>
    </li>
  )
}
