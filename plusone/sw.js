const C='plusone-1',CORE=['./','app.css','app.js','config.js','archivo.woff2','icon-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('plusone-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const x=r.clone();e.waitUntil(caches.open(C).then(c=>c.put(e.request,x)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('./'))))});
const apps=()=>self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l.filter(c=>c.url.startsWith(self.registration.scope)));
self.addEventListener('push',e=>{let d={};try{d=e.data.json()}catch{}
 e.waitUntil(Promise.all([self.registration.showNotification(d.title||'Plus One',{body:d.body||'Something’s happened.',icon:'icon-192.png',badge:'icon-192.png',data:{tab:d.tab||'today'}}),apps().then(l=>l.forEach(c=>c.postMessage({})))]))});
self.addEventListener('notificationclick',e=>{e.notification.close();const tab=e.notification.data?.tab||'today';
 e.waitUntil(apps().then(async l=>{if(l[0]){await l[0].focus();l[0].postMessage({tab})}else await self.clients.openWindow('./#'+tab)}))});
