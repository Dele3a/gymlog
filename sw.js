const CACHE="gymlog-cache-v36";
const MEDIA_CACHE="gymlog-media-v1";
const FILES=["./","./index.html","./app.js","./gym-exercises.js","./exercise-library.js","./manifest.webmanifest","./icon.svg","./icon-192.png","./icon-512.png","./font-anton.woff","./font-fira-400.woff","./font-fira-500.woff","./font-fira-600.woff","./exercise-media.js","./figure-render.js","./exercise-figures.js","./i18n.js","./i18n-fr.js"];

self.addEventListener("install",event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  // Cache each asset independently. A single optional icon failure must not
  // prevent the new worker from installing and replacing an older broken cache.
  await Promise.all(FILES.map(async path=>{
   try{
    const response=await fetch(path,{cache:"reload"});
    if(response.ok)await cache.put(path,response);
   }catch(error){console.warn("GYMLOG cache skipped:",path,error)}
  }));
  await self.skipWaiting();
 })());
});

self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key.startsWith("gymlog-cache-")&&key!==CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
 })());
});

self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET")return;
 const url=new URL(request.url);
 // Exercise pictures (RepDB / Everkinetic files on jsDelivr, pinned to a commit) never change:
 // keep a copy after the first view so the Library works offline in the gym.
 if((url.hostname==="cdn.jsdelivr.net"&&/^\/gh\/(RepDB\/exercise-dataset|everkinetic\/data)@[0-9a-f]{7,40}\/.+\.(webp|svg)$/.test(url.pathname))||(url.hostname==="pub-585d42eb1aa64a67aedf483ec328d3fe.r2.dev"&&/^\/exercise-posters\/.+\.jpg$/.test(url.pathname))){
  event.respondWith((async()=>{
   const cache=await caches.open(MEDIA_CACHE),hit=await cache.match(request);
   if(hit)return hit;
   const response=await fetch(request);
   if(response.ok||response.type==="opaque")cache.put(request,response.clone()).catch(()=>{});
   return response;
  })());
  return;
 }
 // Never intercept other cross-origin requests (RepDB JSON, videos). Let the browser handle their CORS,
 // response status and timeout without a service-worker HTML fallback.
 if(url.origin!==self.location.origin)return;
 event.respondWith((async()=>{
  const cached=await caches.match(request);
  if(cached)return cached;
  try{
   const response=await fetch(request);
   if(response.ok){
    const cache=await caches.open(CACHE);
    cache.put(request,response.clone()).catch(()=>{});
   }
   return response;
  }catch(error){
   if(request.mode==="navigate"){
    const fallback=await caches.match("./index.html");
    if(fallback)return fallback;
   }
   throw error;
  }
 })());
});
