export function DemoBadge({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="demo-badge" onClick={onClick} aria-label="Demo data: all events are invented. Tap for details.">
      Demo data
    </button>
  )
}
