// الشبكة أولاً ثم النسخة المخزنة، حتى يعمل التطبيق بدون إنترنت. لا ننتظر شبكة بطيئة أكثر من ثانيتين ونصف،
// وبعد أول مرة لا ترد فيها نفتح من الجهاز فوراً ونحدّث في الخلفية
const C='app-v16',FILES=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','zxing.js','scan.js'];let bad=0;
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('app-')&&n!==C).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||u.pathname.endsWith('server.json'))return;
const old=()=>caches.match(r,{ignoreSearch:true}),net=fetch(r).then(async res=>{if(res.ok){const c=await caches.open(C);await c.put(r,res.clone());bad=0}return res});
e.waitUntil(net.catch(()=>{}));
e.respondWith(Promise.race([net,new Promise(ok=>setTimeout(ok,Date.now()-bad<6e4?0:2500)).then(old).then(x=>{if(!x)return net;bad=Date.now();return x})]).catch(()=>{bad=Date.now();return old().then(x=>x||Response.error())}))});
