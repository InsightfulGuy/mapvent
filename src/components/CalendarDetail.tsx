// one of your own calendar events: when, where, directions
import { useId, useState } from "react"
import type { GeoResult } from "../hooks/useGeolocation"
import type { CalendarEntry } from "../lib/calendar"
import { formatLongDay, formatRange } from "../lib/time"
import type { Place } from "../lib/transit"
import type { UserLocation } from "../lib/types"
import { Icon } from "./Icon"
import { PlaceSearch } from "./StopSearch"
import { TransitPanel } from "./TransitPanel"

interface Props {
  entry: CalendarEntry
  now: Date
  location: UserLocation | null
  locating: boolean
  onLocate: () => Promise<GeoResult>
  onSetPlace: (place: Place) => void
  onRemove: () => void
}

export function CalendarDetail({ entry: e, now, location, locating, onLocate, onSetPlace, onRemove }: Props) {
  const [showTransit, setShowTransit] = useState(false)
  const [fixing, setFixing] = useState(false)
  const transitId = useId()

  return (
    <div className="detail">
      <p className="detail__kicker">
        <Icon name="calendar" size={18} /> From your calendar
      </p>

      <dl className="facts">
        <div>
          <dt>
            <Icon name="clock" size={18} /> When
          </dt>
          <dd>
            {formatLongDay(e.startMs)}, {formatRange(e.startMs, e.endMs)}
          </dd>
        </div>
        <div>
          <dt>
            <Icon name="location" size={18} /> Where
          </dt>
          <dd>{e.coordinates ? e.venueName : "Not found yet"}</dd>
        </div>
      </dl>
      {e.locationText && e.locationText !== e.venueName && <p className="detail__note">In your calendar: {e.locationText}</p>}
      {e.notes && <p className="detail__desc">{e.notes}</p>}

      {(!e.coordinates || fixing) && (
        <div className="transit">
          {!e.coordinates && <p>The location couldn't be found on the map. Search for it to get directions.</p>}
          <PlaceSearch
            onPick={(p) => {
              onSetPlace(p)
              setFixing(false)
            }}
          />
        </div>
      )}

      <div className="detail__actions">
        {e.coordinates && (
          <>
            <button type="button" className="btn btn--primary" aria-expanded={showTransit} aria-controls={transitId} onClick={() => setShowTransit((v) => !v)}>
              <Icon name="route" />
              {showTransit ? "Hide directions" : "How to get there"}
            </button>
            <div id={transitId}>
              {showTransit && (
                <TransitPanel event={{ ...e, coordinates: e.coordinates }} now={now} location={location} locating={locating} onLocate={onLocate} />
              )}
            </div>
            <button type="button" className="btn btn--ghost" aria-expanded={fixing} onClick={() => setFixing((v) => !v)}>
              {fixing ? "Keep this place" : "Wrong place? Change it"}
            </button>
          </>
        )}
        {e.url && (
          <a className="btn btn--ghost" href={e.url} target="_blank" rel="noopener noreferrer">
            Link from the event <Icon name="external" size={16} />
          </a>
        )}
        <button type="button" className="btn btn--ghost" onClick={onRemove}>
          <Icon name="trash" /> Remove from Mapvent
        </button>
      </div>
    </div>
  )
}
