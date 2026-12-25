// 離線可用：程式先抓新版、斷網時用存檔；看過的地點資料會留在手機
const V='jtz-18',DATA='jtz-data-2026-12-25g',OCR='jtz-ocr-1',PIC='jtz-pic-1',SHELL=['./','index.html','style.css','zh.js','words.js','link.js','plan.js','app.js','extra.js','smart.js','saved.js','maplink.js','parse.js','cmds.js','lib/leaflet.js','lib/leaflet.css','data/index.json','manifest.webmanifest','icons/icon-192.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('jtz-')&&x!==V&&x!==DATA&&x!==OCR&&x!==PIC).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const big=/\/lib\/(ocr\/|cn2t)/.test(u.pathname),pic=/\/p\/[^?]+\.webp$/.test(u.pathname);if(big||pic||/\/data\/(?!index)/.test(u.pathname)){e.respondWith(caches.open(big?OCR:pic?PIC:DATA).then(async c=>{const h=await c.match(e.request);if(h)return h;const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone());return r}));return}
  // GitHub Pages 會讓手機把檔案留 10 分鐘，這裡每次都跟網站確認有沒有新版
  e.respondWith(fetch(e.request.url,{cache:'no-cache'}).then(r=>{if(r.ok){const x=r.clone();caches.open(V).then(c=>c.put(e.request,x))}return r}).catch(async()=>await caches.match(e.request,{ignoreSearch:true})||(e.request.mode==='navigate'?caches.match('index.html'):Response.error())))});
