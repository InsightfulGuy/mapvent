// no tile caching, OSM policy doesn't allow it
// BUILD gets filled in by vite.config.ts
const BUILD = /*__BUILD__*/ { version: "dev", files: [] };

const CACHE = `mapvent-${BUILD.version}`
// old name, so caches from before the rename get cleaned up too
const OLD_PREFIXES = ["mapvent-", "zuri-tonight-"]
// shared calendar file waiting for the app (name without the prefix, so activate doesn't delete it)
const INBOX = "share-inbox"

// install
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(BUILD.files))
      .then(() => self.skipWaiting()),
  )
})

// activate: drop old caches
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => OLD_PREFIXES.some((p) => k.startsWith(p)) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

// fetch
self.addEventListener("fetch", (event) => {
  const request = event.request
  const url = new URL(request.url)

  // android "share -> mapvent" (share_target in the manifest) arrives as a POST.
  // there's no server to receive it, so the file is parked in a small cache and the
  // app opens with ?shared=1 and picks it up from there
  if (request.method === "POST" && url.pathname.endsWith("/share-target")) {
    event.respondWith(
      (async () => {
        const form = await request.formData()
        const file = form.get("file")
        const body = file && typeof file !== "string" ? await file.text() : String(form.get("text") || "")
        const inbox = await caches.open(INBOX)
        await inbox.put("shared", new Response(body))
        return Response.redirect(new URL("./?shared=1", self.registration.scope).href, 303)
      })(),
    )
    return
  }

  // own files only. tiles and the transit api (transport.opendata.ch) are
  // other origins, so their responses never land in this cache
  if (request.method !== "GET" || url.origin !== self.location.origin) return

  // pages: network first
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match("./index.html", { ignoreSearch: true })))
    return
  }

  // events.json: stale-while-revalidate
  if (url.pathname.endsWith("/data/events.json")) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const cached = await cache.match(request)
        const fresh = fetch(request)
          .then((res) => {
            if (res.ok) cache.put(request, res.clone())
            return res
          })
          .catch(() => cached)
        return cached || fresh
      }),
    )
    return
  }

  // hashed assets: cache first
  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((res) => {
          if (res.ok) caches.open(CACHE).then((cache) => cache.put(request, res.clone()))
          return res
        }),
    ),
  )
})

// notification click -> open/focus app
self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  const target = new URL(event.notification.data?.url || "./", self.location.href).href
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      const open = clients.find((c) => c.url.startsWith(self.registration.scope))
      return open ? open.focus() : self.clients.openWindow(target)
    }),
  )
})

// TODO web push, needs a server (see src/lib/push.ts)
// self.addEventListener("push", (event) => {
//   const data = event.data ? event.data.json() : {}
//   event.waitUntil(
//     self.registration.showNotification(data.title || "Mapvent", {
//       body: data.body,
//       icon: "./icons/icon-192.png",
//       data: { url: data.url || "./" },
//     }),
//   )
// })
