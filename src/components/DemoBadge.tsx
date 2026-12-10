export function DemoBadge({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="demo-badge" onClick={onClick} aria-label="Sample events are on: they're invented. Tap for details.">
      Samples
    </button>
  )
}
