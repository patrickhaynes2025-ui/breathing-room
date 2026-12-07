/* Offline shell: the app, the painting's textures and the brief. The brief is network first so it stays fresh. */
const V='br-v0.5.0';
const CORE=['./','index.html','app.css','js/main.js','js/config.js','js/store.js','js/nebula.js','js/score.js','js/ppg.js','js/guide.js','js/ai.js','js/learn.js','js/remind.js','js/sync.js','js/events.js','manifest.webmanifest','icons/icon-192.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
/* network first, so a new version shows on the very next load; the cache is only for when there is no connection */
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));}return r;}).catch(()=>caches.match(e.request,{ignoreSearch:true})));});
