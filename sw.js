const CACHE='km-static-v2';
const PRECACHE=['/','/index.html','/marketplace.html','/manifest.webmanifest','/favicon.svg','/responsive.css','/store-v4.css','/analytics-consent.js'];
self.addEventListener('install',event=>{event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(PRECACHE);await self.skipWaiting();})());});
self.addEventListener('activate',event=>{event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(key=>key.startsWith('km-')&&key!==CACHE).map(key=>caches.delete(key)));await self.clients.claim();})());});
self.addEventListener('fetch',event=>{
 const request=event.request;if(request.method!=='GET')return;
 const url=new URL(request.url);if(url.origin!==self.location.origin)return;
 if(url.pathname.startsWith('/api/')||url.pathname.startsWith('/download')||request.headers.has('authorization')||request.headers.has('cookie'))return;
 if(request.mode==='navigate'){event.respondWith((async()=>{try{return await fetch(request,{cache:'no-store'});}catch{const cache=await caches.open(CACHE);return(await cache.match('/index.html'))||Response.error();}})());return;}
 if(!/\.(?:css|js|svg|png|jpg|jpeg|webp|ico|woff2?)$/i.test(url.pathname))return;
 event.respondWith((async()=>{const cache=await caches.open(CACHE);try{const response=await fetch(request);const policy=response.headers.get('cache-control')||'';if(response.ok&&response.type!=='opaque'&&!/no-store|private/i.test(policy))await cache.put(request,response.clone());return response;}catch{return(await cache.match(request))||Response.error();}})());
});
