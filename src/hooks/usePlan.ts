import { useCallback, useEffect, useState } from "react"
import { readJSON, writeJSON } from "../lib/storage"

export const MAX_PLAN = 3

export type AddResult = "added" | "full" | "exists"

export function usePlan() {
  const [ids, setIds] = useState<string[]>(() => readJSON<string[]>("plan", []))

  useEffect(() => writeJSON("plan", ids), [ids])

  const add = useCallback(
    (id: string): AddResult => {
      if (ids.includes(id)) return "exists"
      if (ids.length >= MAX_PLAN) return "full"
      setIds([...ids, id])
      return "added"
    },
    [ids],
  )
  const remove = useCallback((id: string) => setIds((cur) => cur.filter((x) => x !== id)), [])
  const clear = useCallback(() => setIds([]), [])

  return { ids, add, remove, clear, has: (id: string) => ids.includes(id) }
}
