// Keeps a copy of NexForm on the device so it opens without internet. New versions are used as soon as they are online.
const C='nexform-4.1',CORE=['./','index.html','cairo.woff','config.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(CORE.map(x=>new Request(x,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  e.respondWith((async()=>{const c=await caches.open(C),key=e.request.mode==='navigate'?'index.html':u.origin+u.pathname,old=()=>c.match(key);
    try{const r=await Promise.race([fetch(e.request.mode==='navigate'||/\.js$/.test(u.pathname)?new Request(e.request.url,{cache:'no-cache'}):e.request),new Promise((_,no)=>setTimeout(no,4000,Error('slow')))]);if(r.ok)c.put(key,r.clone());return r}catch(x){return await old()||fetch(e.request)}})())});
