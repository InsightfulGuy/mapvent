import { useCallback, useEffect, useRef, useState } from "react"
import { fetchConnections, isAbort, TransitError, type Connection, type TransitErrorKind } from "../lib/transit"
import { toDateKey, zurichParts } from "../lib/time"

export interface TripRequest {
  from: string
  to: string
  arriveByMs: number | null // null = leave now
}

export type ConnectionsState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ok"; connections: Connection[] }
  | { status: "error"; kind: TransitErrorKind }

const REFRESH_COOLDOWN_MS = 30_000

// zurich wall clock time for the api, whatever timezone the phone is in
function zurichDateTime(ms: number) {
  const p = zurichParts(new Date(ms))
  return { date: toDateKey(new Date(ms)), time: `${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}` }
}

// only runs when `req` is set, i.e. after the user tapped "how to get there". never polls
export function useConnections(req: TripRequest | null) {
  const [state, setState] = useState<ConnectionsState>({ status: "idle" })
  const [run, setRun] = useState(0) // bump to fetch again
  const [cooling, setCooling] = useState(false)
  const fresh = useRef(false) // next fetch skips the cache

  const key = req ? `${req.from}|${req.to}|${req.arriveByMs}` : ""

  // page belongs to one trip: new start or destination -> back to page 0, without an extra request
  const [paging, setPaging] = useState({ key, page: 0 })
  const page = paging.key === key ? paging.page : 0
  const setPage = (fn: (p: number) => number) => setPaging({ key, page: fn(page) })

  useEffect(() => {
    if (!req) {
      setState({ status: "idle" })
      return
    }
    const ctrl = new AbortController()
    setState({ status: "loading" })
    const when = req.arriveByMs ? zurichDateTime(req.arriveByMs) : {}
    fetchConnections({ from: req.from, to: req.to, ...when, arrive: req.arriveByMs !== null, page }, { signal: ctrl.signal, fresh: fresh.current })
      .then((connections) => setState({ status: "ok", connections }))
      .catch((err: unknown) => {
        if (isAbort(err)) return
        setState({ status: "error", kind: err instanceof TransitError ? err.kind : "server" })
      })
    fresh.current = false
    // panel or sheet closed -> cancel the request
    return () => ctrl.abort()
  }, [key, page, run])

  // after an error: try again right away, no cooldown
  const retry = useCallback(() => setRun((n) => n + 1), [])

  // refresh realtime info, at most every 30 s (fair use)
  const refresh = useCallback(() => {
    if (cooling) return
    fresh.current = true
    setRun((n) => n + 1)
    setCooling(true)
    setTimeout(() => setCooling(false), REFRESH_COOLDOWN_MS)
  }, [cooling])

  return {
    state,
    page,
    earlier: () => setPage((p) => Math.max(-10, p - 1)),
    later: () => setPage((p) => Math.min(10, p + 1)),
    retry,
    refresh,
    cooling,
  }
}
