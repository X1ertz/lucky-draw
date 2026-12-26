self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(clients.claim()))
self.addEventListener('push', e => {
  const d = e.data.json()
  e.waitUntil(self.registration.showNotification(d.title, { body: d.body, icon: '/icon.png', vibrate: [400, 150, 400, 150, 800], requireInteraction: true, data: d.url }))
})
self.addEventListener('notificationclick', e => {
  e.notification.close()
  e.waitUntil(clients.matchAll({ type: 'window' }).then(l => l[0] ? l[0].focus() : clients.openWindow(e.notification.data)))
})
