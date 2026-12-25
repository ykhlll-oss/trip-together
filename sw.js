// 離線可用：程式先抓新版、斷網時用存檔；看過的地點資料會留在手機
const V='jtz-5',DATA='jtz-data-2026-12-25',OCR='jtz-ocr-1',SHELL=['./','index.html','style.css','app.js','extra.js','smart.js','parse.js','lib/leaflet.js','lib/leaflet.css','data/index.json','manifest.webmanifest','icons/icon-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('jtz-')&&x!==V&&x!==DATA&&x!==OCR).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const big=/\/lib\/(ocr\/|cn2t)/.test(u.pathname);if(big||/\/data\/(?!index)/.test(u.pathname)){e.respondWith(caches.open(big?OCR:DATA).then(async c=>{const h=await c.match(e.request);if(h)return h;const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r}));return}
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const x=r.clone();caches.open(V).then(c=>c.put(e.request,x))}return r}).catch(async()=>await caches.match(e.request,{ignoreSearch:true})||(e.request.mode==='navigate'?caches.match('index.html'):Response.error())))});
