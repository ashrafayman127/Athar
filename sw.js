const C='athar-v8';
const F=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))));self.clients.claim();});
async function ranged(req,res){
  const rng=req.headers.get('range');
  if(!rng)return res;
  const buf=await res.arrayBuffer(),m=/bytes=(\d*)-(\d*)/.exec(rng);
  let s=m&&m[1]?parseInt(m[1],10):0,e=m&&m[2]?parseInt(m[2],10):buf.byteLength-1;
  if(e>=buf.byteLength)e=buf.byteLength-1;
  return new Response(buf.slice(s,e+1),{status:206,headers:{'Content-Type':res.headers.get('Content-Type')||'audio/mp4','Content-Range':'bytes '+s+'-'+e+'/'+buf.byteLength,'Content-Length':String(e-s+1),'Accept-Ranges':'bytes'}});
}
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  if(/\/adhan\/[^/]+\.m4a$/.test(new URL(r.url).pathname)){
    e.respondWith((async()=>{
      const c=await caches.open(C);
      let hit=await c.match(r.url);
      if(!hit){
        const net=await fetch(r.url);
        if(net.status===200){await c.put(r.url,net.clone());hit=net;}else return net;
      }
      return ranged(r,hit);
    })());
    return;
  }
  e.respondWith(fetch(r).then(res=>{
    if(res.status===200){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp)).catch(()=>{});}
    return res;
  }).catch(()=>caches.match(r)));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const stop=e.action==='stop';
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    cs.forEach(c=>c.postMessage({type:stop?'stop-adhan':'noop'}));
    if(stop)return;
    if(cs.length)return cs[0].focus();
    return self.clients.openWindow('./index.html#prayers');
  }));
});
