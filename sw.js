const cacheName = 'matchtown-shell-fbfff0cd6292fa40'
const root = new URL('./', self.location.href)
const shellFiles = ['logo.svg', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png']

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName)
    const response = await fetch(root, { cache: 'reload' })
    if (!response.ok) throw new Error('App shell unavailable')
    const html = await response.clone().text()
    const assets = [...html.matchAll(/(?:href|src)="(\.\/assets\/[^"]+)"/g)].map(([, path]) => path)
    await cache.addAll([...shellFiles, ...assets].map(path => new URL(path, root)))
    await cache.put(root, response)
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('matchtown-shell-') && key !== cacheName) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  if (event.request.method !== 'GET' || url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(async () => {
      const cache = await caches.open(cacheName)
      return cache.match(root)
    }))
  } else if (url.pathname.startsWith(new URL('assets/', root).pathname) || shellFiles.some(name => url.href === new URL(name, root).href)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName)
      // These static assets have identical content with or without an Origin header.
      return await cache.match(url, { ignoreVary: true }) ?? fetch(event.request)
    })())
  }
})
