/* Statbook service worker: offline support after first load.
   Cache version is stamped by build.mjs (content hash) — do not edit by hand
   in statbook-app/ or statbook-native/app/; edit src/sw.js and rebuild. */
const V='statbook-cache-__CACHE_VERSION__';
const SHELL=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png','xlsx.full.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin&&u.pathname.startsWith('/ai/'))return;
  const cdn=/^(fonts\.(googleapis|gstatic)\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com)$/.test(u.hostname);
  if(u.origin!==location.origin&&!cdn)return;
  e.respondWith(caches.open(V).then(async c=>{
    const hit=await c.match(r,{ignoreSearch:true});
    const net=fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(r,res.clone());return res;}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit;}
    const res=await net;if(res)return res;
    if(r.mode==='navigate'){const idx=await c.match('index.html');if(idx)return idx;}
    return new Response('Offline',{status:503,statusText:'Offline'});
  }));
});
