/* Roshan offline shell: always try the network first (so updates arrive at once), fall back to the saved copy when offline */
const C='roshan-shell-v1';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','./index.html','./manifest.json','./icon-192.png']).catch(()=>{})))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  const own=u.origin===location.origin&&!u.pathname.includes('/demo/')&&!u.searchParams.has('u');
  const lib=u.hostname==='www.gstatic.com'&&u.pathname.startsWith('/firebasejs/');
  if(!own&&!lib)return; /* Firestore, Auth and everything else: untouched */
  if(lib){e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));return res})));return}
  e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();const key=r.mode==='navigate'?'./index.html':r;caches.open(C).then(c=>c.put(key,cp))}return res})
    .catch(()=>caches.match(r.mode==='navigate'?'./index.html':r,{ignoreSearch:true}).then(m=>m||caches.match('./index.html'))))});
