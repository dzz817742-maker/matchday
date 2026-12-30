const C='matchday-1',CORE=['./','index.html','app.css','store.js','players.js','app.js','archivo.woff2','icon-180.png','manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
const save=(q,r)=>{if(r.ok){const x=r.clone();caches.open(C).then(c=>c.put(q,x))}return r};
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 const still=/\.(jpg|woff2|png)$/.test(u.pathname),net=()=>fetch(e.request,still?{}:{cache:'no-cache'}).then(r=>save(e.request,r));
 e.respondWith(still?caches.match(e.request).then(r=>r||net()):net().catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))))});
