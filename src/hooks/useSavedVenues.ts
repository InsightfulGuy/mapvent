import { useCallback, useEffect, useState } from "react"
import { readJSON, writeJSON } from "../lib/storage"

export interface SavedVenue {
  id: string
  name: string
}

export function useSavedVenues() {
  const [venues, setVenues] = useState<SavedVenue[]>(() => readJSON<SavedVenue[]>("venues", []))

  useEffect(() => writeJSON("venues", venues), [venues])

  // returns true if saved now
  const toggle = useCallback(
    (venue: SavedVenue): boolean => {
      const saved = venues.some((v) => v.id === venue.id)
      setVenues(saved ? venues.filter((v) => v.id !== venue.id) : [...venues, venue])
      return !saved
    },
    [venues],
  )
  const clear = useCallback(() => setVenues([]), [])

  return { venues, toggle, clear, isSaved: (id: string) => venues.some((v) => v.id === id) }
}
