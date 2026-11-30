// "from your calendar" in My evening: import button + your upcoming events
import { useId } from "react"
import type { CalendarEntry } from "../lib/calendar"
import { formatDay, formatRange } from "../lib/time"
import { Icon } from "./Icon"

interface Props {
  entries: CalendarEntry[]
  now: Date
  importing: boolean
  onImportFile: (file: File) => void
  onOpen: (id: string) => void
  onRemove: (id: string) => void
}

export function CalendarSection({ entries, now, importing, onImportFile, onOpen, onRemove }: Props) {
  const fileId = useId()
  const upcoming = entries.filter((e) => e.endMs > now.getTime())

  return (
    <section className="calendar" aria-labelledby={`${fileId}-h`}>
      <h3 id={`${fileId}-h`} className="section-title">
        From your calendar
      </h3>

      {upcoming.length > 0 ? (
        <ul className="saved__list">
          {upcoming.map((e) => (
            <li key={e.id} className="saved__item">
              <button type="button" className="saved__main" onClick={() => onOpen(e.id)}>
                <span className="saved__name">{e.title}</span>
                <span>
                  {formatDay(e.startMs)} · {formatRange(e.startMs, e.endMs)}
                </span>
                <span className="muted">{e.coordinates ? e.venueName : `Location not found: ${e.locationText || "none given"}`}</span>
              </button>
              <button type="button" className="icon-btn" onClick={() => onRemove(e.id)} aria-label={`Remove ${e.title}`}>
                <Icon name="trash" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">
          Events from your calendar show up on the map, with directions. Share an event from your calendar app to Mapvent, or import a
          calendar file (.ics).
        </p>
      )}

      {/* a real file input under a label styled as a button: keyboard and screen readers work as usual */}
      <input
        id={fileId}
        className="visually-hidden"
        type="file"
        accept=".ics,.vcs,text/calendar,text/x-vcalendar"
        disabled={importing}
        onChange={(ev) => {
          const file = ev.target.files?.[0]
          if (file) onImportFile(file)
          ev.target.value = "" // same file can be picked again
        }}
      />
      <label htmlFor={fileId} className="btn btn--secondary file-btn" aria-disabled={importing}>
        <Icon name="calendar" />
        {importing ? "Importing…" : "Import calendar file"}
      </label>
      <p className="muted calendar__hint">
        Stays on this device. Only the location text is looked up on transport.opendata.ch to put it on the map.
      </p>
    </section>
  )
}
