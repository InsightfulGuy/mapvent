import { FILTER_LABELS } from "../lib/filters"
import type { FilterKey } from "../lib/types"
import { CategoryIcon, Icon } from "./Icon"

const ORDER: FilterKey[] = ["near", "free", "music", "stepFree"]

interface Props {
  active: FilterKey[]
  locating: boolean
  nearLabel: string | null
  onToggle: (key: FilterKey) => void
}

function FilterIcon({ filter }: { filter: FilterKey }) {
  if (filter === "music") return <CategoryIcon category="music" size={18} />
  return <Icon name={filter === "near" ? "location" : filter === "free" ? "ticket" : "access"} size={18} />
}

export function FilterBar({ active, locating, nearLabel, onToggle }: Props) {
  return (
    <div className="chips" role="group" aria-label="Filters">
      {ORDER.map((key) => {
        const on = active.includes(key)
        const isLocating = key === "near" && locating
        const label = isLocating ? "Locating…" : key === "near" && on && nearLabel ? `Near ${nearLabel}` : FILTER_LABELS[key]
        return (
          <button key={key} type="button" className="chip" aria-pressed={on} aria-busy={isLocating} onClick={() => onToggle(key)}>
            {on ? <Icon name="check" size={18} /> : <span className="chip__icon"><FilterIcon filter={key} /></span>}
            <span>{label}</span>
          </button>
        )
      })}
    </div>
  )
}
