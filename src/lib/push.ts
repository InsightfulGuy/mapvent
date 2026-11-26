// web push, not used yet. needs a server
// TODO: vapid keys (web-push pkg), subscribe after permission, send sub to server

export const VAPID_PUBLIC_KEY = "TODO_VAPID_PUBLIC_KEY"
export const SUBSCRIBE_ENDPOINT = "TODO_https://example.invalid/push/subscribe"

export const pushConfigured = () => !VAPID_PUBLIC_KEY.startsWith("TODO")

// base64url -> bytes
export function urlBase64ToUint8Array(base64: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4)
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"))
  const bytes = new Uint8Array(new ArrayBuffer(raw.length))
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
  return bytes
}

export async function subscribeToPush(): Promise<PushSubscription | null> {
  if (!pushConfigured()) {
    console.info("[push] Not configured yet (TODO). Using local notifications only.")
    return null
  }
  const reg = await navigator.serviceWorker.ready
  const existing = await reg.pushManager.getSubscription()
  const subscription =
    existing ??
    (await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    }))
  // TODO send to SUBSCRIBE_ENDPOINT with saved venues
  return subscription
}

export async function unsubscribeFromPush(): Promise<void> {
  if (!pushConfigured()) return
  const reg = await navigator.serviceWorker.ready
  const sub = await reg.pushManager.getSubscription()
  await sub?.unsubscribe()
  // TODO tell server
}
