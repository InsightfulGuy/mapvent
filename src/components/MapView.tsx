// plain leaflet, no react-leaflet

import { useEffect, useMemo, useRef, useState } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import { CATEGORY_INFO, formatPrice } from "../lib/categories"
import { NEAR_RADIUS_M, ZURICH_CENTER } from "../lib/geo"
import type { ResultItem } from "../lib/filters"
import { formatDay, formatTime } from "../lib/time"
import type { UserLocation } from "../lib/types"
import { Icon } from "./Icon"

interface Props {
  items: ResultItem[]
  location: UserLocation | null
  planIds: string[]
  selectedId: string | null
  visible: boolean
  /** changes -> refit */
  fitKey: string
  onSelectVenue: (eventIds: string[]) => void
}

interface VenueGroup {
  venueId: string
  venueName: string
  lat: number
  lng: number
  items: ResultItem[]
}

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false

// one pin per venue
function groupByVenue(items: ResultItem[]): VenueGroup[] {
  const groups = new Map<string, VenueGroup>()
  for (const item of items) {
    const e = item.event
    const g = groups.get(e.venueId) ?? { venueId: e.venueId, venueName: e.venueName, lat: e.coordinates.lat, lng: e.coordinates.lng, items: [] }
    g.items.push(item)
    groups.set(e.venueId, g)
  }
  return [...groups.values()]
}

function pinLabel(g: VenueGroup): string {
  const first = g.items[0].event
  const what = `${CATEGORY_INFO[first.category].label}: ${first.title}, ${formatDay(first.startMs)} ${formatTime(first.startMs)}, ${formatPrice(first.price)}`
  return g.items.length === 1 ? `${g.venueName}. ${what}` : `${g.venueName}, ${g.items.length} events. First: ${what}`
}

function pinHtml(g: VenueGroup, selected: boolean, inPlan: boolean): string {
  const first = g.items[0].event
  const classes = ["pin", selected && "pin--selected", inPlan && "pin--planned"].filter(Boolean).join(" ")
  const count = g.items.length > 1 ? `<span class="pin__count">${g.items.length}</span>` : ""
  const free = g.items.some((i) => i.event.price === 0) ? `<span class="pin__free">Free</span>` : ""
  const planned = inPlan ? `<span class="pin__planned" title="In My evening">★</span>` : ""
  return `<span class="${classes}"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" fill-rule="evenodd" d="${CATEGORY_INFO[first.category].path}"/></svg>${count}${planned}</span>${free}`
}

export default function MapView({ items, location, planIds, selectedId, visible, fitKey, onSelectVenue }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const pinsRef = useRef<L.LayerGroup | null>(null)
  const userRef = useRef<L.LayerGroup | null>(null)
  const [offline, setOffline] = useState(!navigator.onLine)
  const groups = useMemo(() => groupByVenue(items), [items])

  // ref so handlers don't go stale
  const onSelectRef = useRef(onSelectVenue)
  onSelectRef.current = onSelectVenue

  // create map once
  useEffect(() => {
    if (!container.current || mapRef.current) return
    const animate = !reducedMotion()
    const map = L.map(container.current, {
      center: [ZURICH_CENTER.lat, ZURICH_CENTER.lng],
      zoom: 13,
      minZoom: 11,
      maxZoom: 18,
      zoomControl: false,
      zoomAnimation: animate,
      fadeAnimation: animate,
      markerZoomAnimation: animate,
    })
    L.control.zoom({ position: "topright" }).addTo(map)
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map)
    map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>')

    pinsRef.current = L.layerGroup().addTo(map)
    userRef.current = L.layerGroup().addTo(map)
    mapRef.current = map

    container.current.querySelector(".leaflet-control-zoom-in")?.setAttribute("aria-label", "Zoom in")
    container.current.querySelector(".leaflet-control-zoom-out")?.setAttribute("aria-label", "Zoom out")

    const onOnline = () => setOffline(!navigator.onLine)
    window.addEventListener("online", onOnline)
    window.addEventListener("offline", onOnline)
    return () => {
      window.removeEventListener("online", onOnline)
      window.removeEventListener("offline", onOnline)
      map.remove()
      mapRef.current = null
    }
  }, [])

  // pins
  const markersRef = useRef(new Map<string, { marker: L.Marker; group: VenueGroup }>())
  useEffect(() => {
    const layer = pinsRef.current
    if (!layer) return
    layer.clearLayers()
    markersRef.current.clear()
    for (const g of groups) {
      const ids = g.items.map((i) => i.event.id)
      const marker = L.marker([g.lat, g.lng], {
        icon: L.divIcon({ className: "pin-wrap", html: pinHtml(g, false, false), iconSize: [44, 44], iconAnchor: [22, 42] }),
        keyboard: true,
        title: g.venueName,
        riseOnHover: true,
      })
      marker.on("click", () => onSelectRef.current(ids))
      marker.addTo(layer)
      markersRef.current.set(g.venueId, { marker, group: g })

      const el = marker.getElement()
      if (el) {
        el.setAttribute("role", "button")
        el.setAttribute("aria-label", pinLabel(g))
        el.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault()
            onSelectRef.current(ids)
          }
        })
      }
    }
  }, [groups])

  // update pins in place, recreating them loses keyboard focus
  useEffect(() => {
    for (const { marker, group } of markersRef.current.values()) {
      const ids = group.items.map((i) => i.event.id)
      const selected = selectedId !== null && ids.includes(selectedId)
      const inPlan = ids.some((id) => planIds.includes(id))
      const el = marker.getElement()
      if (el) el.innerHTML = pinHtml(group, selected, inPlan)
      marker.setZIndexOffset(selected ? 1000 : 0)
    }
  }, [groups, planIds, selectedId])

  // near me circle
  useEffect(() => {
    const layer = userRef.current
    if (!layer) return
    layer.clearLayers()
    if (!location) return
    L.circle([location.lat, location.lng], {
      radius: NEAR_RADIUS_M,
      className: "near-circle",
      interactive: false,
    }).addTo(layer)
    L.circleMarker([location.lat, location.lng], {
      radius: 7,
      className: "you-dot",
      interactive: false,
    }).addTo(layer)
  }, [location])

  // fit to results
  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const points: L.LatLngExpression[] = groups.map((g) => [g.lat, g.lng])
    if (location) points.push([location.lat, location.lng])
    if (points.length === 0) return
    map.fitBounds(L.latLngBounds(points), { padding: [48, 48], maxZoom: 15, animate: !reducedMotion() })
    // only on filter change, not every update
  }, [fitKey, groups.length === 0])

  // was hidden, re-measure
  useEffect(() => {
    if (visible) mapRef.current?.invalidateSize()
  }, [visible])

  const fitAll = () => {
    const map = mapRef.current
    if (!map || groups.length === 0) return
    map.fitBounds(L.latLngBounds(groups.map((g) => [g.lat, g.lng] as L.LatLngTuple)), { padding: [48, 48], maxZoom: 15 })
  }

  return (
    <div className="map-wrap" hidden={!visible}>
      <div ref={container} className="map" role="region" aria-label="Event map. Use the list view for the same events as a list." />
      <button type="button" className="map-fit" onClick={fitAll} aria-label="Show all events on the map">
        <Icon name="fit" />
      </button>
      {offline && (
        <p className="map-offline" role="status">
          You're offline. The map needs a connection, but the List view works.
        </p>
      )}
    </div>
  )
}
