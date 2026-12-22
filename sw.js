/* Keeps the CRM pages on the phone so it opens without internet. Client data is not kept here. */
const NAME="showy-crm-4",LIB="https://unpkg.com/";
const FILES=["./","index.html","style.css","app.js","manifest.webmanifest","icon-192.png","icon-180.png",LIB+"leaflet@1.9.4/dist/leaflet.css",LIB+"leaflet@1.9.4/dist/leaflet.js",LIB+"leaflet.markercluster@1.5.3/dist/MarkerCluster.css",LIB+"leaflet.markercluster@1.5.3/dist/MarkerCluster.Default.css",LIB+"leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js"];
self.addEventListener("install",e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("showy-crm-")&&x!==NAME).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
 const r=e.request,u=new URL(r.url);if(r.method!=="GET")return;
 if(u.href.startsWith(LIB))return e.respondWith(caches.match(r).then(x=>x||fetch(r)));
 if(u.origin!==location.origin)return;
 const saved=()=>caches.match(r,{ignoreSearch:true}).then(x=>x||(r.mode==="navigate"?caches.match("index.html"):undefined)).then(x=>x||Response.error());
 // Newest version first; the saved copy if the signal is too weak.
 e.respondWith(Promise.race([fetch(r).then(x=>{if(x.ok){const c=x.clone();e.waitUntil(caches.open(NAME).then(k=>k.put(u.pathname,c)))}return x}),new Promise((_,no)=>setTimeout(no,5000))]).catch(saved));
});
