/* Keeps the Work page on the phone so it opens without internet. Change the number whenever a file changes. */
const NAME="showy-work-5";
const PICS="painting flooring ceiling electrical plumbing carpentry kitchen tiles civil glass cleaning task no-material no-workers need-drawing locked no-power waiting client design material site handover office done help rest".split(" ").map(x=>`pics/${x}.webp`);
const FILES=[...PICS,"./","index.html","pics.js","viewer.js","report.js","work.js","work.css","client.html","client.js","manifest.webmanifest","icon-192.png","icon-180.png","../style.css"];
self.addEventListener("install",e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("showy-work-")&&x!==NAME).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
 const r=e.request,u=new URL(r.url);if(r.method!=="GET"||u.origin!==location.origin)return;
 const mine=()=>caches.open(NAME),saved=()=>mine().then(c=>c.match(r,{ignoreSearch:true}).then(x=>x||(r.mode==="navigate"?c.match("index.html"):undefined))).then(x=>x||Response.error());
 // Newest version first; the saved copy if the signal is too weak.
 e.respondWith(Promise.race([fetch(r).then(x=>{if(x.ok){const c=x.clone();e.waitUntil(mine().then(k=>k.put(u.pathname,c)))}return x}),new Promise((_,no)=>setTimeout(no,5000))]).catch(saved));
});
