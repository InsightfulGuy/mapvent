// local only for now. timers get paused in background tabs, real reminders need push (push.ts)

export type NotifyPermission = "unsupported" | "default" | "granted" | "denied"

export function getPermission(): NotifyPermission {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported"
  return Notification.permission as NotifyPermission
}

export async function requestPermission(): Promise<NotifyPermission> {
  if (getPermission() === "unsupported") return "unsupported"
  try {
    return (await Notification.requestPermission()) as NotifyPermission
  } catch {
    return getPermission()
  }
}

export function isIOS(): boolean {
  // ipados says it's a mac
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes("Mac") && navigator.maxTouchPoints > 1)
}

export function isStandalone(): boolean {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    // ios
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

export function permissionExplanation(p: NotifyPermission): string {
  switch (p) {
    case "granted":
      return "On. You'll get a reminder 30 minutes before events in My evening, while the app is open."
    case "denied":
      return "Blocked. To turn them on, allow notifications for this site in your browser or phone settings."
    case "default":
      return "Not asked yet. We'll only ask after you add an event or save a venue."
    case "unsupported":
      return isIOS() && !isStandalone()
        ? "On iPhone, notifications only work after you add the app to your home screen (Share → Add to Home Screen)."
        : "This browser doesn't support notifications. Reminders still show inside the app."
  }
}

// via service worker if there is one (needed on android)
export async function showNotification(title: string, body: string, tag: string): Promise<boolean> {
  if (getPermission() !== "granted") return false
  const options: NotificationOptions = {
    body,
    tag,
    icon: `${import.meta.env.BASE_URL}icons/icon-192.png`,
    badge: `${import.meta.env.BASE_URL}icons/icon-192.png`,
    data: { url: import.meta.env.BASE_URL },
  }
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) {
      await reg.showNotification(title, options)
      return true
    }
    new Notification(title, options)
    return true
  } catch {
    return false
  }
}

export const REMINDER_MINUTES = 30
