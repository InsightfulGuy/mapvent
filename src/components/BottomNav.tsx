import type { View } from "../lib/types"
import { Icon, type IconName } from "./Icon"

interface Props {
  view: View
  planCount: number
  savedCount: number
  onView: (view: View) => void
  onEvening: () => void
  onSaved: () => void
}

export function BottomNav({ view, planCount, savedCount, onView, onEvening, onSaved }: Props) {
  return (
    <nav className="bottom-nav" aria-label="Main">
      <NavButton icon="map" label="Map" pressed={view === "map"} onClick={() => onView("map")} />
      <NavButton icon="list" label="List" pressed={view === "list"} onClick={() => onView("list")} />
      <NavButton icon="moon" label="My evening" count={planCount} onClick={onEvening} />
      <NavButton icon="bookmark" label="Saved" count={savedCount} onClick={onSaved} />
    </nav>
  )
}

interface NavButtonProps {
  icon: IconName
  label: string
  pressed?: boolean
  count?: number
  onClick: () => void
}

function NavButton({ icon, label, pressed, count, onClick }: NavButtonProps) {
  return (
    <button
      type="button"
      className="nav-btn"
      aria-pressed={pressed}
      onClick={onClick}
      aria-label={count ? `${label}, ${count}` : undefined}
    >
      <span className="nav-btn__icon">
        <Icon name={icon} size={22} />
        {count ? (
          <span className="nav-btn__count" aria-hidden="true">
            {count}
          </span>
        ) : null}
      </span>
      <span className="nav-btn__label">{label}</span>
    </button>
  )
}
