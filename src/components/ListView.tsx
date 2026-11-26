// grouped by day, or flat by distance with near me

import { CATEGORY_INFO, formatPrice } from "../lib/categories"
import type { ResultItem } from "../lib/filters"
import { formatDistance } from "../lib/geo"
import { formatTime, relativeDayLabel } from "../lib/time"
import { CategoryIcon, Icon } from "./Icon"

interface ListProps {
  items: ResultItem[]
  now: Date
  sortedByDistance: boolean
  planIds: string[]
  onOpen: (id: string) => void
  onTogglePlan: (id: string) => void
}

export default function ListView({ items, now, sortedByDistance, planIds, onOpen, onTogglePlan }: ListProps) {
  if (sortedByDistance) {
    return (
      <section className="list" aria-label="Events, closest first">
        <ul className="event-list">
          {items.map((item) => (
            <EventRow key={item.event.id} item={item} now={now} showDay inPlan={planIds.includes(item.event.id)} onOpen={onOpen} onTogglePlan={onTogglePlan} />
          ))}
        </ul>
      </section>
    )
  }

  const groups: { label: string; items: ResultItem[] }[] = []
  for (const item of items) {
    const label = relativeDayLabel(item.event.startMs, now)
    const last = groups[groups.length - 1]
    if (last?.label === label) last.items.push(item)
    else groups.push({ label, items: [item] })
  }

  return (
    <section className="list" aria-label="Events">
      {groups.map((g) => (
        <div key={g.label} className="day-group">
          <h2 className="day-group__title">{g.label}</h2>
          <ul className="event-list">
            {g.items.map((item) => (
              <EventRow key={item.event.id} item={item} now={now} inPlan={planIds.includes(item.event.id)} onOpen={onOpen} onTogglePlan={onTogglePlan} />
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}

interface RowProps {
  item: ResultItem
  now: Date
  inPlan: boolean
  showDay?: boolean
  onOpen: (id: string) => void
  onTogglePlan: (id: string) => void
}

export function EventRow({ item, now, inPlan, showDay, onOpen, onTogglePlan }: RowProps) {
  const e = item.event
  const access = e.accessibility
  return (
    <li className={`event-row${inPlan ? " event-row--planned" : ""}`}>
      <button type="button" className="event-row__main" onClick={() => onOpen(e.id)}>
        <span className="event-row__time">
          {showDay && <span className="event-row__day">{relativeDayLabel(e.startMs, now)}</span>}
          {formatTime(e.startMs)}
        </span>
        <span className="event-row__body">
          <span className="event-row__title">{e.title}</span>
          <span className="event-row__meta">
            <CategoryIcon category={e.category} size={16} />
            {CATEGORY_INFO[e.category].label} · {e.venueName}
            {item.distance !== undefined && ` · ${formatDistance(item.distance)}`}
          </span>
          <span className="tags">
            <span className={`tag${e.price === 0 ? " tag--strong" : ""}`}>{formatPrice(e.price)}</span>
            {access.stepFree === true && <span className="tag">♿︎ Step-free</span>}
            {access.stepFree === false && <span className="tag">Steps</span>}
            {access.stepFree === null && <span className="tag tag--muted">Access unknown</span>}
            {access.quiet === true && <span className="tag">Quiet</span>}
            {item.running && <span className="tag tag--live">● Running</span>}
            {inPlan && <span className="tag tag--strong">★ In my evening</span>}
          </span>
        </span>
      </button>
      <button
        type="button"
        className="icon-btn event-row__add"
        aria-pressed={inPlan}
        aria-label={inPlan ? `Remove ${e.title} from My evening` : `Add ${e.title} to My evening`}
        onClick={() => onTogglePlan(e.id)}
      >
        <Icon name={inPlan ? "check" : "plus"} />
      </button>
    </li>
  )
}
