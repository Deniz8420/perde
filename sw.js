const D='perde-5';
self.addEventListener('install',e=>{e.waitUntil(caches.open(D).then(c=>c.addAll(['./','icon-192.png','mini.webp','acik.webp','kapali.webp'])));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==D).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('push',e=>{let v={};try{v=e.data.json()}catch{}
 e.waitUntil(self.registration.showNotification(v.baslik||'Perde',{body:v.metin||'Yeni gelişme var',icon:'icon-192.png',tag:v.id||'perde-'+Date.now(),lang:'tr',data:{id:v.id||''}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=new URL('./'+(e.notification.data?.id?'#e-'+e.notification.data.id:'#haberler'),self.registration.scope).href;
 e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async l=>{const c=l.find(x=>x.url.startsWith(self.registration.scope));if(c){await c.focus();if(c.navigate)try{return await c.navigate(u)}catch{}}return self.clients.openWindow(u)}))});
// önce internet, olmazsa son kayıtlı kopya
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;const ayni=new URL(e.request.url).origin===location.origin,font=/fonts\.(googleapis|gstatic)\.com$/.test(new URL(e.request.url).hostname);if(!ayni&&!font)return;
 if(new URL(e.request.url).pathname.endsWith('/data.json'))return; // liste hep internetten gelir, yedeğini uygulama tutar
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(D).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('./'):Response.error()))))});
