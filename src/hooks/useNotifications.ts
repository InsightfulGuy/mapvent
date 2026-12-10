import { useCallback, useEffect, useState } from "react"
import { getPermission, requestPermission, showNotification, REMINDER_MINUTES, type NotifyPermission } from "../lib/notifications"
import { readJSON, writeJSON } from "../lib/storage"
import { formatTime } from "../lib/time"
// anything with a start time and a place: your calendar events
interface Remindable {
  id: string
  title: string
  startMs: number
  venueName: string
}

// recheck on focus, could have changed in settings
export function useNotificationPermission() {
  const [permission, setPermission] = useState<NotifyPermission>(getPermission)

  useEffect(() => {
    const refresh = () => setPermission(getPermission())
    document.addEventListener("visibilitychange", refresh)
    window.addEventListener("focus", refresh)
    return () => {
      document.removeEventListener("visibilitychange", refresh)
      window.removeEventListener("focus", refresh)
    }
  }, [])

  const request = useCallback(async () => {
    const result = await requestPermission()
    setPermission(result)
    return result
  }, [])

  return { permission, request }
}

// reminders 30 min before, only while app is open
export function useReminders(events: Remindable[], permission: NotifyPermission, onInApp: (text: string) => void) {
  useEffect(() => {
    const timers: number[] = []
    const now = Date.now()

    for (const e of events) {
      const remindAt = e.startMs - REMINDER_MINUTES * 60_000
      const delay = remindAt - now
      // past, or too far for setTimeout (~24 days)
      if (delay <= 0 || delay > 2_147_000_000) continue

      timers.push(
        window.setTimeout(() => {
          const fired = readJSON<string[]>("reminded", [])
          if (fired.includes(e.id)) return
          writeJSON("reminded", [...fired, e.id].slice(-50))

          const text = `${e.title} starts at ${formatTime(e.startMs)} at ${e.venueName}.`
          onInApp(`In ${REMINDER_MINUTES} min: ${text}`)
          if (permission === "granted") {
            void showNotification(`In ${REMINDER_MINUTES} minutes`, text, `reminder-${e.id}`)
          }
        }, delay),
      )
    }
    return () => timers.forEach((t) => window.clearTimeout(t))
  }, [events, permission, onInApp])
}

export const explainerDismissed = () => readJSON<boolean>("notifyExplainerDismissed", false)
export const setExplainerDismissed = () => writeJSON("notifyExplainerDismissed", true)
