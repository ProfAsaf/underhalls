/* UNDERHALLS offline worker. Update workflow: bump CACHE, commit, push, then open online once and relaunch. */
const CACHE="uh2t-v30f";
/* the paintings have a cache of their own, so that a new version does not have to fetch them again. Bump it only when a picture has changed under the same name */
const ART="uh2t-art-2";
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
    caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k!==ART&&k.startsWith("uh2t-")).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const u=new URL(e.request.url);
  if(u.origin!==location.origin)return;
  if(u.pathname.includes("/art/")){ /* a painting: the copy on the phone first. Without one and without a network the page gets an error, and shows the small picture */
    /* looked up by its exact address: with ignoreSearch Chrome goes through all the pictures it has, each time */
    e.respondWith(caches.open(ART).then(c=>c.match(e.request,{ignoreVary:true}).then(hit=>hit||fetch(e.request).then(res=>{
      if(res&&res.ok)e.waitUntil(c.put(e.request,res.clone()).catch(()=>{}));
      return res;
    }))));
    return;
  }
  e.respondWith(
    fetch(e.request).then(res=>{
      if(res&&res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(e.request,cp));}
      return res;
    }).catch(()=>caches.open(CACHE).then(c=>c.match(e.request,{ignoreSearch:true}).then(hit=>hit||c.match("./index.html"))))
  );
});
