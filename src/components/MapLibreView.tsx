// vector map: tilt, 3d buildings, fly-to, evening route

import { useEffect, useMemo, useRef, useState } from "react"
import { LngLatBounds, Map as GLMap, Marker, NavigationControl, setWorkerUrl, type GeoJSONSource } from "maplibre-gl"
import "maplibre-gl/dist/maplibre-gl.css"
// default worker path breaks once vite bundles it
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url"
import { NEAR_RADIUS_M, ZURICH_CENTER } from "../lib/geo"
import type { ResultItem } from "../lib/filters"
import type { UserLocation } from "../lib/types"
import { Icon } from "./Icon"
import { groupByVenue, pinHtml, pinLabel, type VenueGroup } from "./pins"

export interface PlanStop {
  id: string
  title: string
  lat: number
  lng: number
}

// your own calendar events
export interface MinePin {
  id: string
  title: string
  when: string // "Sat 5 Dec 20:00", for the label
  lat: number
  lng: number
}

const CALENDAR_SVG = `<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" fill-rule="evenodd" d="M7 2h2v2h6V2h2v2h3v17H4V4h3V2zM6 9v10h12V9H6zm2 2h3v3H8v-3z"/></svg>`

interface Props {
  items: ResultItem[]
  mine: MinePin[]
  onSelectMine: (id: string) => void
  location: UserLocation | null
  planIds: string[]
  planStops: PlanStop[]
  selectedId: string | null
  visible: boolean
  fitKey: string
  onSelectVenue: (eventIds: string[]) => void
}

// openfreemap, no key needed
const STYLES = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
}
const darkQuery = () => window.matchMedia("(prefers-color-scheme: dark)")
const styleUrl = () => (darkQuery().matches ? STYLES.dark : STYLES.light)
const cssVar = (name: string, fallback: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

setWorkerUrl(workerUrl)

const EMPTY ={ type: "FeatureCollection" as const, features: [] }

function circle(lat: number, lng: number, radiusM: number, steps = 64) {
  const coords: [number, number][] = []
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2
    const dLat = (radiusM * Math.sin(a)) / 111_320
    const dLng = (radiusM * Math.cos(a)) / (111_320 * Math.cos((lat * Math.PI) / 180))
    coords.push([lng + dLng, lat + dLat])
  }
  return { type: "Feature" as const, properties: {}, geometry: { type: "Polygon" as const, coordinates: [coords] } }
}

function point(lat: number, lng: number) {
  return { type: "Feature" as const, properties: {}, geometry: { type: "Point" as const, coordinates: [lng, lat] } }
}

function line(stops: PlanStop[]) {
  return { type: "Feature" as const, properties: {}, geometry: { type: "LineString" as const, coordinates: stops.map((s) => [s.lng, s.lat]) } }
}

// custom layers get wiped on setStyle, so this runs on every style.load
function addOverlays(map: GLMap) {
  const accent = cssVar("--c-accent", "#b8361a")
  const focus = cssVar("--c-focus", "#1f5fd1")
  const surface = cssVar("--c-surface", "#ffffff")
  const building = cssVar("--map-building", "#e0ddd8")

  if (map.getSource("openmaptiles") && !map.getLayer("building-3d")) {
    map.addLayer({
      id: "building-3d",
      type: "fill-extrusion",
      source: "openmaptiles",
      "source-layer": "building",
      minzoom: 14,
      filter: ["!", ["has", "hide_3d"]],
      paint: {
        "fill-extrusion-base": ["get", "render_min_height"],
        "fill-extrusion-height": ["get", "render_height"],
        "fill-extrusion-color": building,
        "fill-extrusion-opacity": 0.85,
      },
    })
  }

  map.addSource("near", { type: "geojson", data: EMPTY })
  map.addLayer({ id: "near-fill", type: "fill", source: "near", paint: { "fill-color": accent, "fill-opacity": 0.06 } })
  map.addLayer({ id: "near-line", type: "line", source: "near", paint: { "line-color": accent, "line-width": 1.5, "line-dasharray": [3, 3] } })

  map.addSource("route", { type: "geojson", data: EMPTY })
  map.addLayer({
    id: "route",
    type: "line",
    source: "route",
    layout: { "line-cap": "round", "line-join": "round" },
    paint: { "line-color": accent, "line-width": 4, "line-opacity": 0.75, "line-dasharray": [1, 2] },
  })

  map.addSource("you", { type: "geojson", data: EMPTY })
  map.addLayer({
    id: "you",
    type: "circle",
    source: "you",
    paint: { "circle-radius": 7, "circle-color": focus, "circle-stroke-color": surface, "circle-stroke-width": 3 },
  })
}

export default function MapLibreView({ items, mine, onSelectMine, location, planIds, planStops, selectedId, visible, fitKey, onSelectVenue }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const mapRef = useRef<GLMap | null>(null)
  const markersRef = useRef(new Map<string, { marker: Marker; group: VenueGroup }>())
  const [offline, setOffline] = useState(!navigator.onLine)
  const [tilted, setTilted] = useState(true)
  const [tour, setTour] = useState<string | null>(null)
  const tourCancel = useRef(false)
  const groups = useMemo(() => groupByVenue(items), [items])

  // ref so handlers don't go stale
  const onSelectRef = useRef(onSelectVenue)
  onSelectRef.current = onSelectVenue

  // latest overlay data, used after a style reload
  const overlayRef = useRef({ location, planStops })
  overlayRef.current = { location, planStops }

  const syncOverlays = () => {
    const map = mapRef.current
    if (!map) return
    const { location, planStops } = overlayRef.current
    const set = (id: string, data: object) => (map.getSource(id) as GeoJSONSource | undefined)?.setData(data as never)
    set("near", location ? circle(location.lat, location.lng, NEAR_RADIUS_M) : EMPTY)
    set("you", location ? point(location.lat, location.lng) : EMPTY)
    set("route", planStops.length >= 2 ? line(planStops) : EMPTY)
  }

  // create map once
  useEffect(() => {
    if (!container.current || mapRef.current) return
    const map = new GLMap({
      container: container.current,
      style: styleUrl(),
      center: [ZURICH_CENTER.lng, ZURICH_CENTER.lat],
      zoom: 13,
      minZoom: 10,
      maxZoom: 19,
      pitch: 45,
      maxPitch: 70,
    })
    map.addControl(new NavigationControl({ visualizePitch: true }), "top-right")
    map.on("style.load", () => {
      addOverlays(map)
      syncOverlays()
    })
    // user grabs the map -> stop the tour
    const stopTour = () => (tourCancel.current = true)
    map.on("dragstart", stopTour)
    map.on("wheel", stopTour)
    mapRef.current = map

    const onScheme = () => map.setStyle(styleUrl(), { diff: false })
    const scheme = darkQuery()
    scheme.addEventListener("change", onScheme)
    const onOnline = () => setOffline(!navigator.onLine)
    window.addEventListener("online", onOnline)
    window.addEventListener("offline", onOnline)
    return () => {
      scheme.removeEventListener("change", onScheme)
      window.removeEventListener("online", onOnline)
      window.removeEventListener("offline", onOnline)
      map.remove()
      mapRef.current = null
    }
  }, [])

  // pins (dom markers, so they survive style changes and stay focusable)
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    for (const { marker } of markersRef.current.values()) marker.remove()
    markersRef.current.clear()
    for (const g of groups) {
      const ids = g.items.map((i) => i.event.id)
      const el = document.createElement("div")
      el.className = "pin-wrap"
      el.style.width = el.style.height = "44px"
      el.tabIndex = 0
      el.setAttribute("role", "button")
      el.setAttribute("aria-label", pinLabel(g))
      el.innerHTML = pinHtml(g, false, false)
      el.addEventListener("click", (ev) => {
        ev.stopPropagation()
        onSelectRef.current(ids)
      })
      el.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault()
          onSelectRef.current(ids)
        }
      })
      const marker = new Marker({ element: el, anchor: "bottom" }).setLngLat([g.lng, g.lat]).addTo(map)
      markersRef.current.set(g.venueId, { marker, group: g })
    }
  }, [groups])

  // calendar pins, separate from the event pins so filters don't hide them
  const onSelectMineRef = useRef(onSelectMine)
  onSelectMineRef.current = onSelectMine
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const markers = mine.map((m) => {
      const el = document.createElement("div")
      el.className = "pin-wrap"
      el.style.width = el.style.height = "44px"
      el.tabIndex = 0
      el.setAttribute("role", "button")
      el.setAttribute("aria-label", `Your calendar: ${m.title}, ${m.when}`)
      el.innerHTML = `<span class="pin pin--mine">${CALENDAR_SVG}</span>`
      const open = (ev: Event) => {
        ev.stopPropagation()
        onSelectMineRef.current(m.id)
      }
      el.addEventListener("click", open)
      el.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault()
          open(ev)
        }
      })
      return new Marker({ element: el, anchor: "bottom" }).setLngLat([m.lng, m.lat]).addTo(map)
    })
    return () => markers.forEach((mk) => mk.remove())
  }, [mine])

  // update pins in place, recreating them loses keyboard focus
  useEffect(() => {
    for (const { marker, group } of markersRef.current.values()) {
      const ids = group.items.map((i) => i.event.id)
      const selected = selectedId !== null && ids.includes(selectedId)
      const el = marker.getElement()
      el.innerHTML = pinHtml(group, selected, ids.some((id) => planIds.includes(id)))
      el.style.zIndex = selected ? "2" : ""
    }
  }, [groups, planIds, selectedId])

  // fly to the selected pin, keep it above the sheet
  useEffect(() => {
    const map = mapRef.current
    if (!map || !selectedId || tour) return
    const g = groups.find((g) => g.items.some((i) => i.event.id === selectedId))
    if (!g) return
    map.flyTo({ center: [g.lng, g.lat], zoom: Math.max(map.getZoom(), 15.5), pitch: tilted ? 55 : 0, offset: [0, -140], speed: 0.9 })
  }, [selectedId])

  useEffect(syncOverlays, [location, planStops])

  // fit to results, only on filter change
  useEffect(() => {
    const map = mapRef.current
    if (!map || groups.length === 0) return
    const b = new LngLatBounds()
    groups.forEach((g) => b.extend([g.lng, g.lat]))
    if (location) b.extend([location.lng, location.lat])
    map.fitBounds(b, { padding: 60, maxZoom: 15, pitch: tilted ? 45 : 0 })
  }, [fitKey, groups.length === 0])

  // was hidden, re-measure
  useEffect(() => {
    if (visible) mapRef.current?.resize()
  }, [visible])

  const toggleTilt = () => {
    const next = !tilted
    setTilted(next)
    mapRef.current?.easeTo({ pitch: next ? 55 : 0, bearing: next ? mapRef.current.getBearing() : 0 })
  }

  const fitAll = () => {
    const map = mapRef.current
    if (!map || groups.length === 0) return
    const b = new LngLatBounds()
    groups.forEach((g) => b.extend([g.lng, g.lat]))
    map.fitBounds(b, { padding: 60, maxZoom: 15 })
  }

  const playTour = async () => {
    const map = mapRef.current
    if (!map || planStops.length === 0) return
    tourCancel.current = false
    for (const [i, s] of planStops.entries()) {
      if (tourCancel.current) break
      setTour(`${i + 1}/${planStops.length} · ${s.title}`)
      map.flyTo({ center: [s.lng, s.lat], zoom: 16.5, pitch: 62, bearing: -20 + i * 60, speed: 0.6, curve: 1.6 })
      await new Promise((r) => map.once("moveend", r))
      if (tourCancel.current) break
      await sleep(1800)
    }
    setTour(null)
    if (!tourCancel.current && planStops.length > 1) {
      const b = new LngLatBounds()
      planStops.forEach((s) => b.extend([s.lng, s.lat]))
      map.fitBounds(b, { padding: 80, maxZoom: 16, pitch: 45, bearing: 0 })
    }
  }

  return (
    <div className="map-wrap" hidden={!visible}>
      <div ref={container} className="map" role="region" aria-label="Event map. Use the list view for the same events as a list." />
      <div className="map-tools">
        <button type="button" className="map-tool" onClick={toggleTilt} aria-pressed={tilted} aria-label="3D view">
          3D
        </button>
        <button type="button" className="map-tool" onClick={fitAll} aria-label="Show all events on the map">
          <Icon name="fit" />
        </button>
      </div>
      {planStops.length > 0 && (
        <button
          type="button"
          className="map-tour"
          onClick={() => {
            if (!tour) return void playTour()
            tourCancel.current = true
            mapRef.current?.stop()
          }}
        >
          {tour ? "Stop" : "▶ Fly through my evening"}
        </button>
      )}
      <p className="map-tour-status" role="status">
        {tour}
      </p>
      {offline && (
        <p className="map-offline" role="status">
          You're offline. The map needs a connection, but the List view works.
        </p>
      )}
    </div>
  )
}
