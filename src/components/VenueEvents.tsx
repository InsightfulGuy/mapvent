// a pin with several sample events at one place: pick one
import { CATEGORY_INFO, formatPrice } from "../lib/categories"
import type { ResultItem } from "../lib/filters"
import { formatTime, relativeDayLabel } from "../lib/time"
import { CategoryIcon } from "./Icon"

export function VenueEvents({ items, now, onOpen }: { items: ResultItem[]; now: Date; onOpen: (id: string) => void }) {
  return (
    <ul className="event-list">
      {items.map(({ event: e, running }) => (
        <li key={e.id} className="event-row">
          <button type="button" className="event-row__main" onClick={() => onOpen(e.id)}>
            <span className="event-row__time">
              <span className="event-row__day">{relativeDayLabel(e.startMs, now)}</span>
              {formatTime(e.startMs)}
            </span>
            <span className="event-row__body">
              <span className="event-row__title">{e.title}</span>
              <span className="event-row__meta">
                <CategoryIcon category={e.category} size={16} />
                {CATEGORY_INFO[e.category].label} · {formatPrice(e.price)}
                {running && " · running now"}
              </span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
