import { useCallback, useEffect, useMemo, useState } from "react"
import { loadEvents, prepareEvents } from "../lib/events"
import { toDateKey } from "../lib/time"
import type { EventsFile, LoadedEvent } from "../lib/types"

interface EventsState {
  events: LoadedEvent[]
  loading: boolean
  error: string | null
  hasSample: boolean
  retry: () => void
}

// sample events, only loaded once "sample events" is switched on
export function useEvents(now: Date, enabled: boolean): EventsState {
  const [file, setFile] = useState<EventsFile | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!enabled || file) return
    let cancelled = false
    setError(null)
    loadEvents()
      .then((data) => !cancelled && setFile(data))
      .catch((err: unknown) => !cancelled && setError(err instanceof Error ? err.message : "Could not load events"))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- file only gates a second load
  }, [attempt, enabled])

  // only redo when the day changes
  const dayKey = toDateKey(now)
  const events = useMemo(
    () => (file ? prepareEvents(file, new Date()) : []),
    [file, dayKey],
  )

  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  return {
    events,
    loading: enabled && !file && !error,
    error,
    hasSample: events.some((e) => e.sample),
    retry,
  }
}
