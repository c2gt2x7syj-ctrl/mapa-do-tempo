// Mapa do Tempo · service worker só para os avisos (não guarda cache do app)
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

self.addEventListener('push', (event) => {
  let d = {}
  try { d = event.data ? event.data.json() : {} } catch (_) { d = { body: event.data && event.data.text() } }
  event.waitUntil(self.registration.showNotification(d.title || 'Mapa do Tempo', {
    body: d.body || '',
    icon: '/ocp-mapa-192.png',
    badge: '/ocp-mapa-192.png',
    tag: d.tag || 'mapa',
    data: { url: d.url || '/#/tempo' },
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const alvo = new URL((event.notification.data && event.notification.data.url) || '/#/tempo', self.location.origin).href
  event.waitUntil((async () => {
    const abertas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const c of abertas) {
      if (new URL(c.url).origin === self.location.origin) { await c.focus(); try { await c.navigate(alvo) } catch (_) {} return }
    }
    await self.clients.openWindow(alvo)
  })())
})
