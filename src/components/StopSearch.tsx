// search field with a result list: stops (start point) or places (calendar location).
// waits 300 ms after typing, needs 2+ characters
import { useEffect, useId, useState } from "react"
import { isAbort, searchPlaces, searchStops, type Place, type Stop } from "../lib/transit"

type Result<T> = { status: "idle" } | { status: "loading" } | { status: "ok"; items: T[] } | { status: "error" }

interface Props<T extends { id: string; name: string }> {
  label: string
  placeholder: string
  noun: [string, string] // ["stop", "stops"]
  search: (q: string, signal: AbortSignal) => Promise<T[]>
  onPick: (item: T) => void
}

export function LocationSearch<T extends { id: string; name: string }>({ label, placeholder, noun, search, onPick }: Props<T>) {
  const inputId = useId()
  const [query, setQuery] = useState("")
  const [result, setResult] = useState<Result<T>>({ status: "idle" })

  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) {
      setResult({ status: "idle" })
      return
    }
    const ctrl = new AbortController()
    const timer = setTimeout(() => {
      setResult({ status: "loading" })
      search(q, ctrl.signal)
        .then((items) => setResult({ status: "ok", items: items.slice(0, 6) }))
        .catch((err: unknown) => !isAbort(err) && setResult({ status: "error" }))
    }, 300)
    // typing again cancels the timer and any request still running
    return () => {
      clearTimeout(timer)
      ctrl.abort()
    }
  }, [query, search])

  const message =
    result.status === "loading"
      ? "Searching…"
      : result.status === "error"
        ? "Search didn't work. Check your connection and try again."
        : result.status === "ok"
          ? result.items.length === 0
            ? `No ${noun[1]} found. Try another name.`
            : `${result.items.length} ${result.items.length === 1 ? noun[0] : noun[1]} found`
          : ""

  return (
    <div className="stop-search">
      <label htmlFor={inputId} className="stop-search__label">
        {label}
      </label>
      <input
        id={inputId}
        className="text-input"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        enterKeyHint="search"
      />
      <p className="stop-search__status" role="status">
        {message}
      </p>
      {result.status === "ok" && result.items.length > 0 && (
        <ul className="area-list">
          {result.items.map((item, i) => (
            <li key={`${item.id}-${i}`}>
              <button type="button" className="area-btn" onClick={() => onPick(item)}>
                {item.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export const StopSearch = ({ onPick }: { onPick: (s: Stop) => void }) => (
  <LocationSearch label="Or start from a stop" placeholder="e.g. Hardbrücke" noun={["stop", "stops"]} search={searchStops} onPick={onPick} />
)

export const PlaceSearch = ({ onPick }: { onPick: (p: Place) => void }) => (
  <LocationSearch label="Find the place" placeholder="e.g. Rote Fabrik or Seestrasse 395" noun={["place", "places"]} search={searchPlaces} onPick={onPick} />
)
