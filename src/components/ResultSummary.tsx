import { NEAR_RADIUS_M } from "../lib/geo"
import { TIME_LABELS } from "../lib/time"
import type { UserLocation, ViewState } from "../lib/types"

interface Props {
  count: number
  state: ViewState
  dateLabel: string
  location: UserLocation | null
  unknownAccessHidden: number
  onChangeLocation: () => void
}

export function ResultSummary({ count, state, dateLabel, location, unknownAccessHidden, onChangeLocation }: Props) {
  const near = state.filters.includes("near") && location
  return (
    <div className="summary">
      <p className="summary__text" role="status" aria-live="polite">
        <strong>
          {count} {count === 1 ? "event" : "events"}
        </strong>
        {" · "}
        {state.time === "date" ? dateLabel : TIME_LABELS[state.time]}
        {near && ` · within ${NEAR_RADIUS_M / 1000} km of ${location.label}`}
        {unknownAccessHidden > 0 && ` · ${unknownAccessHidden} hidden (access unknown)`}
      </p>
      {near && (
        <button type="button" className="link-btn" onClick={onChangeLocation}>
          Change place
        </button>
      )}
    </div>
  )
}
