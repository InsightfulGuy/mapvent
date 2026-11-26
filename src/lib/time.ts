// everything in zurich time via Intl, no date lib

import type { TimeMode } from "./types"

export const TZ = "Europe/Zurich"

// before 5am still counts as last night
export const DAY_STARTS_AT = 5
export const NIGHT_STARTS_AT = 17
export const NOW_LOOKAHEAD_HOURS = 2

const HOUR = 60 * 60 * 1000

export interface ZurichParts {
  year: number
  month: number // 1–12
  day: number
  hour: number
  minute: number
  weekday: number // 1 = Monday … 7 = Sunday
}

const partsFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "numeric",
  minute: "numeric",
  weekday: "short",
  hourCycle: "h23",
})
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]

export function zurichParts(date: Date): ZurichParts {
  const get = (type: string) => partsFormatter.formatToParts(date).find((p) => p.type === type)?.value ?? ""
  return {
    year: Number(get("year")),
    month: Number(get("month")),
    day: Number(get("day")),
    hour: Number(get("hour")),
    minute: Number(get("minute")),
    weekday: WEEKDAYS.indexOf(get("weekday")) + 1,
  }
}

// ms ahead of utc
function zurichOffset(date: Date): number {
  const p = zurichParts(date)
  const wallClockAsUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute)
  const minute = Math.floor(date.getTime() / 60000) * 60000
  return wallClockAsUtc - minute
}

// day overflow is fine: (2026, 11, 32) = 2 dec
export function zurichDate(year: number, month: number, day: number, hour = 0, minute = 0): Date {
  const asUtc = Date.UTC(year, month - 1, day, hour, minute)
  // correct once in case of dst switch
  let result = asUtc - zurichOffset(new Date(asUtc))
  const check = asUtc - zurichOffset(new Date(result))
  if (check !== result) result = check
  return new Date(result)
}

// same wall clock time n days later
export function addZurichDays(date: Date, days: number): Date {
  const p = zurichParts(date)
  return zurichDate(p.year, p.month, p.day + days, p.hour, p.minute)
}

export function toDateKey(date: Date): string {
  const p = zurichParts(date)
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`
}

// 1am saturday belongs to friday
export function nightOf(now: Date): ZurichParts {
  const p = zurichParts(now)
  if (p.hour >= DAY_STARTS_AT) return p
  return zurichParts(addZurichDays(now, -1))
}

export interface TimeWindow {
  from: number // ms
  to: number // ms
}

export function getWindow(mode: TimeMode, now: Date, pickedDate: string): TimeWindow {
  const nowMs = now.getTime()
  switch (mode) {
    case "now":
      return { from: nowMs, to: nowMs + NOW_LOOKAHEAD_HOURS * HOUR }

    case "tonight": {
      const n = nightOf(now)
      return {
        from: zurichDate(n.year, n.month, n.day, NIGHT_STARTS_AT).getTime(),
        to: zurichDate(n.year, n.month, n.day + 1, DAY_STARTS_AT).getTime(),
      }
    }

    case "weekend": {
      // fri 17:00 -> mon 05:00
      const n = nightOf(now)
      const daysToFriday = n.weekday <= 5 ? 5 - n.weekday : -(n.weekday - 5)
      return {
        from: zurichDate(n.year, n.month, n.day + daysToFriday, NIGHT_STARTS_AT).getTime(),
        to: zurichDate(n.year, n.month, n.day + daysToFriday + 3, DAY_STARTS_AT).getTime(),
      }
    }

    case "date": {
      const [y, m, d] = pickedDate.split("-").map(Number)
      if (!y || !m || !d) return getWindow("tonight", now, pickedDate)
      return {
        from: zurichDate(y, m, d, DAY_STARTS_AT).getTime(),
        to: zurichDate(y, m, d + 1, DAY_STARTS_AT).getTime(),
      }
    }
  }
}

// formatting

const timeFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit" })
const dayFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" })
const longDayFmt = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" })

export const formatTime = (ms: number) => timeFmt.format(ms)
export const formatDay = (ms: number) => dayFmt.format(ms)
export const formatLongDay = (ms: number) => longDayFmt.format(ms)
export const formatRange = (startMs: number, endMs: number) => `${formatTime(startMs)}–${formatTime(endMs)}`

export function relativeDayLabel(ms: number, now: Date): string {
  const today = nightOf(now)
  const event = nightOf(new Date(ms))
  const diffDays = Math.round(
    (Date.UTC(event.year, event.month - 1, event.day) - Date.UTC(today.year, today.month - 1, today.day)) / (24 * HOUR),
  )
  if (diffDays === 0) return "Today"
  if (diffDays === 1) return "Tomorrow"
  return formatDay(ms)
}

export const TIME_LABELS: Record<TimeMode, string> = {
  now: "Now",
  tonight: "Tonight",
  weekend: "This weekend",
  date: "Date",
}
