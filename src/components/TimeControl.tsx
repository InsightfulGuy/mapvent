// real radios underneath

import { useRef } from "react"
import { TIME_LABELS, formatDay, zurichDate } from "../lib/time"
import type { TimeMode } from "../lib/types"

const MODES: TimeMode[] = ["now", "tonight", "weekend", "date"]

interface Props {
  time: TimeMode
  date: string
  onChange: (time: TimeMode, date?: string) => void
}

export function TimeControl({ time, date, onChange }: Props) {
  const dateInput = useRef<HTMLInputElement>(null)
  const [y, m, d] = date.split("-").map(Number)
  const dateLabel = y ? formatDay(zurichDate(y, m, d, 12).getTime()) : "Date"

  return (
    <fieldset className="segmented">
      <legend className="visually-hidden">When</legend>
      {MODES.map((mode) => (
        <label key={mode} className="segmented__option">
          <input
            type="radio"
            name="time"
            value={mode}
            checked={time === mode}
            onChange={() => {
              onChange(mode)
              // open picker right away
              if (mode === "date") {
                requestAnimationFrame(() => {
                  try {
                    dateInput.current?.showPicker()
                  } catch {
                    dateInput.current?.focus()
                  }
                })
              }
            }}
          />
          <span>{mode === "date" && time === "date" ? dateLabel : TIME_LABELS[mode]}</span>
        </label>
      ))}
      <input
        ref={dateInput}
        className={time === "date" ? "date-input" : "date-input date-input--hidden"}
        type="date"
        aria-label="Pick a date"
        value={date}
        tabIndex={time === "date" ? 0 : -1}
        onChange={(e) => e.target.value && onChange("date", e.target.value)}
      />
    </fieldset>
  )
}
