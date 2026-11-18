const CACHE='km-cloud-sync-v1';
const ASSETS=['/','/index.html','/marketplace.html','/studio.html','/manifest.webmanifest','/account.html','/supabase-config.js'];

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await cache.addAll(ASSETS);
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
  if(request.method!=='GET') return;
  const url=new URL(request.url);
  if(url.origin!==self.location.origin) return;

  // Always check the network first for HTML navigations so deployments are not hidden by stale cache.
  if(request.mode==='navigate'){
    event.respondWith((async()=>{
      try{
        const response=await fetch(request,{cache:'no-store'});
        if(response.ok){
          const cache=await caches.open(CACHE);
          await cache.put(request,response.clone());
        }
        return response;
      }catch(error){
        const cache=await caches.open(CACHE);
        const path=url.pathname;
        const fallback=path==='/studio.html'?'/studio.html':path==='/marketplace.html'?'/marketplace.html':'/index.html';
        return (await cache.match(request))||(await cache.match(fallback))||(await cache.match('/index.html'));
      }
    })());
    return;
  }

  // Cache only successful same-origin static responses; never store 404/500 pages.
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{
      const response=await fetch(request);
      if(response.ok&&response.type!=='opaque') await cache.put(request,response.clone());
      return response;
    }catch(error){
      return (await cache.match(request))||Response.error();
    }
  })());
});