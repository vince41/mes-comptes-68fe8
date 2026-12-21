const CACHE='mes-comptes-0.5.67';
const ASSETS=["./automation.js","./bankflow.js","./categorymemory.js","./categorysync.js","./creditseries.js","./editfix.js","./forecast-v0534.js","./grouping.js","./index.html","./manifest.webmanifest","./occurrenceguard.js","./operationguard.js","./paymentmodel.js","./photo.webp","./projectionedit.js","./realtimesync.js","./savingsledger.js","./version.json","./workspace.css","./workspace.js"];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS.map(p=>new Request(p+'?v=0.5.67',{cache:'reload'})))))});
self.addEventListener('message',e=>{if(e.data==='ACTIVATE_UPDATE')self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('mes-comptes-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==self.location.origin)return;
 e.respondWith(fetch(e.request,{cache:'no-store'}).then(r=>r).catch(async()=>{
  const c=await caches.open(CACHE);
  return await c.match(e.request,{ignoreSearch:true})||(e.request.mode==='navigate'?await c.match('./index.html'):Response.error());
 }));
});
