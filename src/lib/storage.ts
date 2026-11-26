// localStorage can throw (private mode etc), falls back to memory

const PREFIX = "zt:"
const memory = new Map<string, string>()

export const storageAvailable: boolean = (() => {
  try {
    const key = PREFIX + "__test"
    localStorage.setItem(key, "1")
    localStorage.removeItem(key)
    return true
  } catch {
    return false
  }
})()

export function readJSON<T>(key: string, fallback: T): T {
  let raw: string | null | undefined
  try {
    raw = localStorage.getItem(PREFIX + key)
  } catch {
    raw = memory.get(PREFIX + key)
  }
  if (raw == null) raw = memory.get(PREFIX + key)
  if (raw == null) return fallback
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

export function writeJSON(key: string, value: unknown): void {
  const raw = JSON.stringify(value)
  memory.set(PREFIX + key, raw)
  try {
    localStorage.setItem(PREFIX + key, raw)
  } catch {
    // already in memory
  }
}

export function clearAll(): void {
  memory.clear()
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIX))
      .forEach((k) => localStorage.removeItem(k))
  } catch {
    // ignore
  }
}
