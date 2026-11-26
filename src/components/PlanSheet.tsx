import { MAX_PLAN } from "../hooks/usePlan"
import type { NotifyPermission } from "../lib/notifications"
import { formatDay, formatRange } from "../lib/time"
import type { LoadedEvent } from "../lib/types"
import { Icon } from "./Icon"
import { NotificationStatus } from "./NotificationStatus"

interface Props {
  events: LoadedEvent[]
  now: Date
  permission: NotifyPermission
  onOpen: (id: string) => void
  onRemove: (id: string) => void
  onClear: () => void
  onEnableNotifications: () => void
}

function gapText(prev: LoadedEvent, next: LoadedEvent): { text: string; warn: boolean } {
  const minutes = Math.round((next.startMs - prev.endMs) / 60_000)
  if (minutes < 0) return { text: `Overlaps by ${-minutes} min with the event before`, warn: true }
  if (minutes < 15) return { text: `Only ${minutes} min to get there`, warn: true }
  if (minutes < 180) return { text: `${minutes} min to get there`, warn: false }
  return { text: "Later that day", warn: false }
}

export function PlanSheet({ events, now, permission, onOpen, onRemove, onClear, onEnableNotifications }: Props) {
  if (events.length === 0) {
    return (
      <div className="plan">
        <p className="empty__text">
          Pick 2–3 events for one evening. Tap <strong>+</strong> next to any event in the list, or “Add to My evening” in its details.
        </p>
        <NotificationStatus permission={permission} onEnable={onEnableNotifications} />
      </div>
    )
  }

  return (
    <div className="plan">
      <p className="muted">
        {events.length} of {MAX_PLAN} events
      </p>
      <ol className="timeline">
        {events.map((e, i) => {
          const over = e.endMs <= now.getTime()
          const gap = i > 0 ? gapText(events[i - 1], e) : null
          return (
            <li key={e.id} className={`timeline__item${over ? " timeline__item--over" : ""}`}>
              {gap && (
                <p className={`timeline__gap${gap.warn ? " timeline__gap--warn" : ""}`}>
                  {gap.warn && <span aria-hidden="true">⚠ </span>}
                  {gap.text}
                </p>
              )}
              <div className="timeline__card">
                <button type="button" className="timeline__main" onClick={() => onOpen(e.id)}>
                  <span className="timeline__time">
                    {formatDay(e.startMs)} · {formatRange(e.startMs, e.endMs)}
                    {over && " · over"}
                  </span>
                  <span className="timeline__title">{e.title}</span>
                  <span className="muted">{e.venueName}</span>
                </button>
                <button type="button" className="icon-btn" onClick={() => onRemove(e.id)} aria-label={`Remove ${e.title} from My evening`}>
                  <Icon name="trash" />
                </button>
              </div>
            </li>
          )
        })}
      </ol>
      <NotificationStatus permission={permission} onEnable={onEnableNotifications} />
      <button type="button" className="btn btn--ghost" onClick={onClear}>
        Clear my evening
      </button>
    </div>
  )
}
