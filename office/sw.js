/* Keeps the Work page on the phone so it opens without internet. Change the number whenever a file changes. */
const NAME="showy-office-2";
const PICS="painting flooring ceiling electrical plumbing carpentry kitchen tiles civil glass cleaning task no-material no-workers need-drawing locked no-power waiting client design material site handover office done help rest vendor quote laminate paint lights handles fabric bathroom samples ambulance police fire hospital siren pin morning evening brief team-design team-site team-buy team-hr team-accounts team-sales attendance delivery fluted slab fabrication curtains waterproof stone ac wallpaper demolition furniture debris logo".split(" ").map(x=>`pics/${x}.webp`);
const FILES=[...PICS,"./","index.html","pics.js","viewer.js","home.js","report.js","more.js","teams.js","pdf.js","hr.js","xls.js","view3d.js","design.js","hub.js","guide.js","learn.js","estimate.js","s.html","qr/qrcode.js","qr/jsQR.js","meeting.js","work.js","work.css","client.html","client.js","manifest.webmanifest","icon-192.png","icon-180.png","../style.css"];
self.addEventListener("install",e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("showy-office-")&&x!==NAME).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{
 const r=e.request,u=new URL(r.url);if(r.method!=="GET"||u.origin!==location.origin)return;
 const mine=()=>caches.open(NAME),saved=()=>mine().then(c=>c.match(r,{ignoreSearch:true}).then(x=>x||(r.mode==="navigate"?c.match("index.html"):undefined))).then(x=>x||Response.error());
 // The 3D program is big and never changes within a release: the saved copy first, and no time limit on a weak signal.
 if(u.pathname.includes("/office/3d/"))return e.respondWith(mine().then(c=>c.match(u.pathname)).then(x=>x||fetch(r).then(y=>{if(y.ok){const c=y.clone();e.waitUntil(mine().then(k=>k.put(u.pathname,c)))}return y})));
 // Newest version first; the saved copy if the signal is too weak.
 e.respondWith(Promise.race([fetch(r).then(x=>{if(x.ok){const c=x.clone();e.waitUntil(mine().then(k=>k.put(u.pathname,c)))}return x}),new Promise((_,no)=>setTimeout(no,5000))]).catch(saved));
});
