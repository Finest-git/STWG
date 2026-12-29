/* Service Worker der neuen App (flims finest Hauswart, Ordner /neu/)
   - Die App-Seite (index.html) wird zuerst aus dem Netz geholt, aber nur max. 3 Sekunden lang.
     Kommt in dieser Zeit nichts (Keller, Tiefgarage, schlechter Empfang), startet die gespeicherte Version.
   - Bilder und übrige Dateien kommen sofort aus dem Speicher und werden im Hintergrund aktualisiert.
   Dadurch muss CACHE nicht mehr bei jedem Update geändert werden. */
const CACHE='neu-v5';
const FILES=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./fonts/inter.woff2','./fonts/fraunces-700.woff2','../karte.webp','../kopf.webp','../logo.png'];
const TIMEOUT=3000;

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE)
    .then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'}))))
    .then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys()
    .then(k=>Promise.all(k.filter(x=>x.indexOf('neu-')===0&&x!==CACHE).map(x=>caches.delete(x))))
    .then(()=>self.clients.claim()));
});

function fromNet(req,c){
  return fetch(req.url,{cache:'no-cache',credentials:'same-origin'}).then(r=>{ if(r&&r.ok) c.put(req.url,r.clone()); return r; });
}

/* App-Seite: Netz zuerst, nach 3 Sekunden Speicher */
function page(e){
  return caches.open(CACHE).then(c=>{
    const cached=()=>c.match(e.request,{ignoreSearch:true}).then(m=>m||c.match('./index.html'));
    const net=fromNet(e.request,c);
    e.waitUntil(net.catch(()=>{}));
    return new Promise(res=>{
      let done=false;
      const finish=r=>{ if(!done&&r){ done=true; res(r); } };
      const t=setTimeout(()=>cached().then(finish),TIMEOUT);
      net.then(r=>{ clearTimeout(t); finish(r); })
         .catch(()=>{ clearTimeout(t); cached().then(m=>{ if(m) finish(m); else { done=true; res(Response.error()); } }); });
    });
  });
}

/* Übrige Dateien: sofort aus dem Speicher, im Hintergrund aktualisieren */
function asset(e){
  return caches.open(CACHE).then(c=>c.match(e.request,{ignoreSearch:true}).then(m=>{
    const net=fromNet(e.request,c);
    if(m){ e.waitUntil(net.catch(()=>{})); return m; }
    return net.catch(()=>Response.error());
  }));
}

self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET'||new URL(req.url).origin!==location.origin) return;
  const isPage=req.mode==='navigate'||/\/(index\.html)?$/.test(new URL(req.url).pathname);
  e.respondWith(isPage?page(e):asset(e));
});
