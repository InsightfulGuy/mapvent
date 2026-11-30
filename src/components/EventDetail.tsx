import { useId, useState } from "react"
import type { GeoResult } from "../hooks/useGeolocation"
import { CATEGORY_INFO, formatPrice } from "../lib/categories"
import { formatDistance } from "../lib/geo"
import { formatLongDay, formatRange } from "../lib/time"
import type { LoadedEvent, UserLocation } from "../lib/types"
import { CategoryIcon, Icon } from "./Icon"
import { TransitPanel } from "./TransitPanel"

interface Props {
  event: LoadedEvent
  now: Date
  distance?: number
  inPlan: boolean
  venueSaved: boolean
  onTogglePlan: () => void
  onToggleVenue: () => void
  // for directions
  location: UserLocation | null
  locating: boolean
  onLocate: () => Promise<GeoResult>
}

const yesNoUnknown = (v: boolean | null) => (v === true ? "Yes" : v === false ? "No" : "Unknown")

export function EventDetail({ event: e, now, distance, inPlan, venueSaved, onTogglePlan, onToggleVenue, location, locating, onLocate }: Props) {
  const running = e.startMs <= now.getTime() && e.endMs > now.getTime()
  const [showTransit, setShowTransit] = useState(false)
  const transitId = useId()
  return (
    <div className="detail">
      <p className="detail__kicker">
        <CategoryIcon category={e.category} size={18} />
        {CATEGORY_INFO[e.category].label}
        {e.sample && <span className="tag tag--demo">Demo event</span>}
      </p>

      <dl className="facts">
        <div>
          <dt>
            <Icon name="clock" size={18} /> When
          </dt>
          <dd>
            {formatLongDay(e.startMs)}, {formatRange(e.startMs, e.endMs)}
            {running && <span className="tag tag--live">● Running now</span>}
          </dd>
        </div>
        <div>
          <dt>
            <Icon name="location" size={18} /> Where
          </dt>
          <dd>
            {e.venueName}
            {distance !== undefined && <span className="muted"> · {formatDistance(distance)} away</span>}
          </dd>
        </div>
        <div>
          <dt>
            <Icon name="ticket" size={18} /> Price
          </dt>
          <dd>{formatPrice(e.price)}</dd>
        </div>
        <div>
          <dt>
            <Icon name="access" size={18} /> Step-free
          </dt>
          <dd>{yesNoUnknown(e.accessibility.stepFree)}</dd>
        </div>
        <div>
          <dt>
            <Icon name="quiet" size={18} /> Quiet
          </dt>
          <dd>{yesNoUnknown(e.accessibility.quiet)}</dd>
        </div>
      </dl>
      {e.accessibility.notes && <p className="detail__note">{e.accessibility.notes}</p>}
      {e.accessibility.stepFree === null && (
        <p className="detail__note">We don't know about access here yet. Check with the venue before you go.</p>
      )}

      <p className="detail__desc">{e.shortDescription}</p>

      <div className="detail__actions">
        <button type="button" className={`btn ${inPlan ? "btn--secondary" : "btn--primary"}`} aria-pressed={inPlan} onClick={onTogglePlan}>
          <Icon name={inPlan ? "check" : "plus"} />
          {inPlan ? "In My evening (remove)" : "Add to My evening"}
        </button>
        <button type="button" className="btn btn--secondary" aria-expanded={showTransit} aria-controls={transitId} onClick={() => setShowTransit((v) => !v)}>
          <Icon name="route" />
          {showTransit ? "Hide directions" : "How to get there"}
        </button>
        {/* only mounted after the tap, so nothing is sent to the timetable api before */}
        <div id={transitId}>{showTransit && <TransitPanel event={e} now={now} location={location} locating={locating} onLocate={onLocate} />}</div>
        <button type="button" className="btn btn--secondary" aria-pressed={venueSaved} onClick={onToggleVenue}>
          <Icon name={venueSaved ? "bookmark" : "bookmarkOutline"} />
          {venueSaved ? "Venue saved" : "Save venue"}
        </button>
      </div>

      <p className="detail__source">
        {e.sourceUrl ? (
          <a href={e.sourceUrl} target="_blank" rel="noopener noreferrer">
            Original event page <Icon name="external" size={16} />
          </a>
        ) : (
          <span className="muted">No source link: this is an invented demo event.</span>
        )}
      </p>
    </div>
  )
}
