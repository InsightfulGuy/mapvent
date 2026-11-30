import { useCallback, useEffect, useState } from "react"
import { importCalendar, type CalendarEntry, type ImportResult } from "../lib/calendar"
import { readJSON, writeJSON } from "../lib/storage"
import type { Place } from "../lib/transit"

// your own calendar events, kept in this browser only
export function useCalendar() {
  const [entries, setEntries] = useState<CalendarEntry[]>(() => readJSON<CalendarEntry[]>("calendar", []))
  const [importing, setImporting] = useState(false)

  useEffect(() => writeJSON("calendar", entries), [entries])

  // same event imported again (same uid + start) replaces the old one
  const importText = useCallback(async (text: string): Promise<ImportResult> => {
    setImporting(true)
    try {
      const result = await importCalendar(text, Date.now())
      setEntries((old) => {
        const byId = new Map(old.map((e) => [e.id, e]))
        for (const e of result.entries) byId.set(e.id, e)
        return [...byId.values()].sort((a, b) => a.startMs - b.startMs)
      })
      return result
    } finally {
      setImporting(false)
    }
  }, [])

  // location wasn't found on import, the user picked it by hand
  const setPlace = useCallback((id: string, place: Place) => {
    setEntries((old) => old.map((e) => (e.id === id ? { ...e, coordinates: { lat: place.lat, lng: place.lng }, venueName: place.name } : e)))
  }, [])

  const remove = useCallback((id: string) => setEntries((old) => old.filter((e) => e.id !== id)), [])
  const clear = useCallback(() => setEntries([]), [])

  return { entries, importing, importText, setPlace, remove, clear }
}
