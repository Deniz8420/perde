const D='perde-1';
self.addEventListener('install',e=>{e.waitUntil(caches.open(D).then(c=>c.addAll(['./','data.json','icon-192.png'])));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==D).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// önce internet, olmazsa son kayıtlı kopya
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const ayni=new URL(e.request.url).origin===location.origin,font=/fonts\.(googleapis|gstatic)\.com$/.test(new URL(e.request.url).hostname);if(!ayni&&!font)return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(D).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('./'):Response.error()))))});
