import { FILTER_LABELS } from "../lib/filters"
import type { FilterKey, TimeMode, ViewState } from "../lib/types"

interface Props {
  state: ViewState
  onRemoveFilter: (key: FilterKey) => void
  onTime: (time: TimeMode) => void
  outOfDemoRange: boolean
}

export function EmptyState({ state, onRemoveFilter, onTime, outOfDemoRange }: Props) {
  return (
    <div className="empty">
      <p className="empty__title">Nothing matches right now.</p>
      {outOfDemoRange && <p className="empty__text">The demo data only covers last week, this week and next week.</p>}
      <div className="empty__actions">
        {state.filters.map((f) => (
          <button key={f} type="button" className="btn btn--secondary" onClick={() => onRemoveFilter(f)}>
            Remove “{FILTER_LABELS[f]}”
          </button>
        ))}
        {state.time !== "weekend" && (
          <button type="button" className="btn btn--secondary" onClick={() => onTime("weekend")}>
            Show this weekend
          </button>
        )}
        {state.time === "now" && (
          <button type="button" className="btn btn--secondary" onClick={() => onTime("tonight")}>
            Show tonight
          </button>
        )}
      </div>
    </div>
  )
}
