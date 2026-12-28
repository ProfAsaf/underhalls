/* UNDERHALLS offline worker. Update workflow: bump CACHE, commit, push, then open online once and relaunch. */
const CACHE="uh2-v27";
const SEED=["./","./index.html","./icon-180.png","./icon-512.png","./app.webmanifest"];
self.addEventListener("install",e=>{
  e.waitUntil(
    caches.open(CACHE).then(c=>
      Promise.all(SEED.map(u=>c.add(new Request(u,{cache:"reload"})).catch(()=>{}))) /* "reload": straight from the site, not a copy the browser kept from before */
    ).then(()=>self.skipWaiting())
  );
});
self.addEventListener("activate",e=>{
  e.waitUntil(
    /* other games on profasaf.github.io share this cache storage, so only this game's own old caches are deleted */
    caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k.startsWith("uh2-")).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const u=new URL(e.request.url);
  if(u.origin!==location.origin)return;
  e.respondWith(
    fetch(e.request).then(res=>{
      if(res&&res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));}
      return res;
    }).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(hit=>hit||caches.match("./index.html")))
  );
});
