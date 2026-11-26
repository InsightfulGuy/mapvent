import { useCallback, useState } from "react"
import type { UserLocation } from "../lib/types"

export type GeoStatus = "idle" | "locating" | "ok" | "denied" | "unavailable" | "timeout" | "unsupported"

export type GeoResult = { ok: true; location: UserLocation } | { ok: false; reason: Exclude<GeoStatus, "idle" | "locating" | "ok"> }

export function useGeolocation() {
  const [status, setStatus] = useState<GeoStatus>("idle")

  const request = useCallback((): Promise<GeoResult> => {
    if (!("geolocation" in navigator)) {
      setStatus("unsupported")
      return Promise.resolve({ ok: false, reason: "unsupported" })
    }
    setStatus("locating")
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setStatus("ok")
          resolve({
            ok: true,
            location: { source: "gps", lat: pos.coords.latitude, lng: pos.coords.longitude, label: "your location" },
          })
        },
        (err) => {
          const reason = err.code === err.PERMISSION_DENIED ? "denied" : err.code === err.TIMEOUT ? "timeout" : "unavailable"
          setStatus(reason)
          resolve({ ok: false, reason })
        },
        // low accuracy is fine for 2km
        { enableHighAccuracy: false, timeout: 10_000, maximumAge: 5 * 60_000 },
      )
    })
  }, [])

  return { status, request }
}

export const GEO_MESSAGES: Record<Exclude<GeoStatus, "idle" | "locating" | "ok">, string> = {
  denied: "Location access is off for this site. No problem: pick your area instead.",
  unavailable: "Your location couldn't be found right now. Pick your area instead.",
  timeout: "Finding your location took too long. Pick your area instead.",
  unsupported: "This browser can't share a location. Pick your area instead.",
}
