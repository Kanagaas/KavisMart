/* Minimal, non-caching service worker. Avoid caching authenticated pages, API responses or user work. */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',()=>{});
