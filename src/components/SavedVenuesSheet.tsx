import { useState } from "react"
import type { SavedVenue } from "../hooks/useSavedVenues"
import { showNotification, type NotifyPermission } from "../lib/notifications"
import { formatDay, formatTime, zurichParts } from "../lib/time"
import type { LoadedEvent } from "../lib/types"
import { Icon } from "./Icon"
import { NotificationStatus } from "./NotificationStatus"

interface Props {
  venues: SavedVenue[]
  events: LoadedEvent[]
  now: Date
  permission: NotifyPermission
  onOpen: (id: string) => void
  onRemove: (venue: SavedVenue) => void
  onEnableNotifications: () => void
}

export function SavedVenuesSheet({ venues, events, now, permission, onOpen, onRemove, onEnableNotifications }: Props) {
  const [preview, setPreview] = useState<{ title: string; body: string } | null>(null)
  const nowMs = now.getTime()
  const nextAt = (venueId: string) => events.find((e) => e.venueId === venueId && e.endMs > nowMs)

  // demo notification, prefers a saturday event
  const sendDemo = async () => {
    const savedIds = venues.map((v) => v.id)
    const upcoming = events.filter((e) => savedIds.includes(e.venueId) && e.startMs > nowMs)
    const pick = upcoming.find((e) => zurichParts(new Date(e.startMs)).weekday === 6) ?? upcoming[0]
    const content = pick
      ? {
          title: `${pick.venueName} added an event`,
          body: `${pick.title}, ${formatDay(pick.startMs)} at ${formatTime(pick.startMs)}. (Demo notification)`,
        }
      : { title: `${venues[0].name} added an event on Saturday`, body: "Tap to see what's on. (Demo notification)" }
    setPreview(content)
    await showNotification(content.title, content.body, "demo-venue-update")
  }

  return (
    <div className="saved">
      {venues.length === 0 ? (
        <p className="empty__text">Save venues you like (from any event's details) to find their next event quickly.</p>
      ) : (
        <ul className="saved__list">
          {venues.map((v) => {
            const next = nextAt(v.id)
            return (
              <li key={v.id} className="saved__item">
                <button type="button" className="saved__main" onClick={() => next && onOpen(next.id)} disabled={!next}>
                  <span className="saved__name">{v.name}</span>
                  <span className="muted">{next ? `Next: ${next.title}, ${formatDay(next.startMs)} ${formatTime(next.startMs)}` : "No upcoming events"}</span>
                </button>
                <button type="button" className="icon-btn" onClick={() => onRemove(v)} aria-label={`Remove ${v.name} from saved venues`}>
                  <Icon name="trash" />
                </button>
              </li>
            )
          })}
        </ul>
      )}

      <section className="demo-notify" aria-labelledby="demo-notify-title">
        <h3 id="demo-notify-title" className="section-title">
          Demo: venue updates
        </h3>
        <p className="muted">
          Later, the app could tell you when a saved venue adds an event. That needs a server, so for now this button shows what it would look like.
        </p>
        <button type="button" className="btn btn--secondary" onClick={sendDemo} disabled={venues.length === 0}>
          <Icon name="bell" /> Show demo notification
        </button>
        {venues.length === 0 && <p className="muted small">Save a venue first.</p>}
        {preview && (
          <div className="notify-preview" aria-label="Notification preview">
            <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" width={36} height={36} />
            <div>
              <p className="notify-preview__title">{preview.title}</p>
              <p className="notify-preview__body">{preview.body}</p>
            </div>
          </div>
        )}
        {preview && permission !== "granted" && <p className="muted small">Notifications are off here, so this is shown inside the app only.</p>}
        <NotificationStatus permission={permission} onEnable={onEnableNotifications} />
      </section>
    </div>
  )
}
