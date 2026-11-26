// synced to the url. never put gps position in there, only picked areas

import { useEffect, useState } from "react"
import { AREAS } from "../lib/geo"
import { toDateKey } from "../lib/time"
import type { FilterKey, TimeMode, UserLocation, View, ViewState } from "../lib/types"

const VIEWS: View[] = ["map", "list"]
const TIMES: TimeMode[] = ["now", "tonight", "weekend", "date"]
const FILTERS: FilterKey[] = ["free", "near", "music", "stepFree"]

export function defaultViewState(now: Date): ViewState {
  return { view: "map", time: "tonight", date: toDateKey(now), filters: [] }
}

function readUrl(now: Date): ViewState {
  const q = new URLSearchParams(window.location.search)
  const base = defaultViewState(now)
  const view = q.get("view") as View
  const time = q.get("time") as TimeMode
  const date = q.get("date") ?? ""
  let filters = (q.get("f") ?? "").split(",").filter((f): f is FilterKey => FILTERS.includes(f as FilterKey))
  // no area -> drop near, don't ask for location on load
  if (!AREAS.some((a) => a.id === q.get("area"))) filters = filters.filter((f) => f !== "near")
  return {
    view: VIEWS.includes(view) ? view : base.view,
    time: TIMES.includes(time) ? time : base.time,
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : base.date,
    filters,
  }
}

export function useViewState(now: Date, location: UserLocation | null) {
  const [state, setState] = useState<ViewState>(() => readUrl(now))

  useEffect(() => {
    const q = new URLSearchParams()
    if (state.view !== "map") q.set("view", state.view)
    if (state.time !== "tonight") q.set("time", state.time)
    if (state.time === "date") q.set("date", state.date)
    if (state.filters.length) q.set("f", state.filters.join(","))
    if (location?.source === "area" && location.areaId && state.filters.includes("near")) q.set("area", location.areaId)
    const map = new URLSearchParams(window.location.search).get("map")
    if (map) q.set("map", map)
    const search = q.toString()
    window.history.replaceState(null, "", `${window.location.pathname}${search ? "?" + search : ""}`)
  }, [state, location])

  return { state, setState }
}
