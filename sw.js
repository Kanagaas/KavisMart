/* KavisMart PWA service worker — resilient cache/update behavior */
const CACHE='km-cloud-sync-v2';
const ASSETS=['/','/index.html','/marketplace.html','/studio.html','/manifest.webmanifest','/account.html','/supabase-config.js'];

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    // Pre-cache individually: a missing optional page must not prevent SW installation.
    await Promise.all(ASSETS.map(async path=>{
      try{const response=await fetch(path,{cache:'no-store'});if(response.ok)await cache.put(path,response);}catch(_){}
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>key.startsWith('km-')&&key!==CACHE).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin)return;
  if(request.mode==='navigate'){
    event.respondWith((async()=>{
      try{
        const response=await fetch(request,{cache:'no-store'});
        if(response.ok){const cache=await caches.open(CACHE);await cache.put(request,response.clone());}
        return response;
      }catch(_){
        const cache=await caches.open(CACHE);
        const exact=await cache.match(request);
        if(exact)return exact;
        const path=url.pathname;
        const fallback=path==='/studio.html'?'/studio.html':path==='/marketplace.html'?'/marketplace.html':'/index.html';
        return (await cache.match(fallback))||(await cache.match('/'))||new Response('You are offline. This page is not available in the offline cache.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
      }
    })());
    return;
  }
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{
      const response=await fetch(request);
      if(response.ok&&response.type!=='opaque')await cache.put(request,response.clone());
      return response;
    }catch(_){return (await cache.match(request))||Response.error();}
  })());
});
