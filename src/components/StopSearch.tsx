// pick a start stop by name. waits 300 ms after typing, needs 2+ characters
import { useEffect, useId, useState } from "react"
import { isAbort, searchStops, type Stop } from "../lib/transit"

type Result = { status: "idle" } | { status: "loading" } | { status: "ok"; stops: Stop[] } | { status: "error" }

export function StopSearch({ onPick }: { onPick: (stop: Stop) => void }) {
  const inputId = useId()
  const [query, setQuery] = useState("")
  const [result, setResult] = useState<Result>({ status: "idle" })

  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) {
      setResult({ status: "idle" })
      return
    }
    const ctrl = new AbortController()
    const timer = setTimeout(() => {
      setResult({ status: "loading" })
      searchStops(q, ctrl.signal)
        .then((stops) => setResult({ status: "ok", stops: stops.slice(0, 6) }))
        .catch((err: unknown) => !isAbort(err) && setResult({ status: "error" }))
    }, 300)
    // typing again cancels the timer and any request still running
    return () => {
      clearTimeout(timer)
      ctrl.abort()
    }
  }, [query])

  const message =
    result.status === "loading"
      ? "Searching…"
      : result.status === "error"
        ? "Stops couldn't be loaded. Check your connection and try again."
        : result.status === "ok"
          ? result.stops.length === 0
            ? "No stops found. Try another name."
            : `${result.stops.length} ${result.stops.length === 1 ? "stop" : "stops"} found`
          : ""

  return (
    <div className="stop-search">
      <label htmlFor={inputId} className="stop-search__label">
        Or start from a stop
      </label>
      <input
        id={inputId}
        className="text-input"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="e.g. Hardbrücke"
        autoComplete="off"
        enterKeyHint="search"
      />
      <p className="stop-search__status" role="status">
        {message}
      </p>
      {result.status === "ok" && result.stops.length > 0 && (
        <ul className="area-list">
          {result.stops.map((s) => (
            <li key={s.id}>
              <button type="button" className="area-btn" onClick={() => onPick(s)}>
                {s.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
