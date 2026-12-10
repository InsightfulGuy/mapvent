import { Icon, type IconName } from "./Icon"

interface Props {
  upcomingCount: number
  samplesOn: boolean
  onUpcoming: () => void
  onToggleSamples: () => void
}

export function BottomNav({ upcomingCount, samplesOn, onUpcoming, onToggleSamples }: Props) {
  return (
    <nav className="bottom-nav" aria-label="Main">
      <NavButton icon="calendar" label="Upcoming" count={upcomingCount} onClick={onUpcoming} />
      {/* a switch: aria-pressed says on/off, the label stays the same */}
      <NavButton icon="map" label="Sample events" pressed={samplesOn} onClick={onToggleSamples} />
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
    <button type="button" className="nav-btn" aria-pressed={pressed} onClick={onClick} aria-label={count ? `${label}, ${count}` : undefined}>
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
