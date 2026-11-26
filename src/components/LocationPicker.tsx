import { AREAS } from "../lib/geo"
import type { UserLocation } from "../lib/types"
import { Icon } from "./Icon"

interface Props {
  message: string | null
  current: UserLocation | null
  locating: boolean
  onUseGps: () => void
  onPickArea: (areaId: string) => void
}

export function LocationPicker({ message, current, locating, onUseGps, onPickArea }: Props) {
  return (
    <div className="location">
      {message && (
        <p className="notice" role="alert">
          {message}
        </p>
      )}
      <button type="button" className="btn btn--primary" onClick={onUseGps} aria-busy={locating}>
        <Icon name="location" />
        {locating ? "Finding you…" : "Use my location"}
      </button>
      <p className="muted small">Your location stays on your device. It's only used to sort events by distance.</p>

      <h3 className="section-title">Or pick an area</h3>
      <ul className="area-list">
        {AREAS.map((a) => {
          const selected = current?.areaId === a.id
          return (
            <li key={a.id}>
              <button type="button" className="area-btn" aria-pressed={selected} onClick={() => onPickArea(a.id)}>
                <span>{a.name}</span>
                {selected && <Icon name="check" />}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
