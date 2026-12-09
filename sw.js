/* Service worker: network-first (always try the latest page), cache only as fallback.
   Handles same-origin files only; Supabase / CDN requests are never touched. */
const CACHE="qh-admin-v2";
const SHELL=["./","index.html","manifest.webmanifest","icon-180.png","icon-192.png","icon-512.png"];
self.addEventListener("install",e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).catch(()=>{}));self.skipWaiting()});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const r=e.request;
  if(r.method!=="GET"||new URL(r.url).origin!==location.origin)return;
  e.respondWith(fetch(r).then(res=>{const copy=res.clone();caches.open(CACHE).then(c=>c.put(r,copy)).catch(()=>{});return res}).catch(()=>caches.match(r).then(m=>m||caches.match("./"))))});

/* ===== Web Push ===== */
self.addEventListener("push",e=>{
  let d={};try{d=e.data.json()}catch(_){d={title:"New reservation",body:e.data?e.data.text():""}}
  e.waitUntil(self.registration.showNotification(d.title||"New reservation",{body:d.body||"",tag:d.tag||"reservation",icon:"icon-192.png",badge:"icon-192.png",data:{url:d.url||"./"}}))});
self.addEventListener("notificationclick",e=>{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>{
    for(const c of cs){if("focus" in c)return c.focus()}
    return self.clients.openWindow((e.notification.data&&e.notification.data.url)||"./")}))});
