// File dell'app: prima la rete (così gli aggiornamenti arrivano subito), poi la copia salvata.
const CACHE='quaderno';
const APP=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png'];
const LIBS=["https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js", "https://cdn.jsdelivr.net/npm/marked@12.0.2/marked.min.js", "https://cdn.jsdelivr.net/npm/dompurify@3.2.4/dist/purify.min.js", "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js", "https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css"];
const STATIC=['cdn.jsdelivr.net','cdnjs.cloudflare.com','fonts.googleapis.com','fonts.gstatic.com'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll([...APP,...LIBS])));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  const req=e.request, url=new URL(req.url);
  const own=url.origin===location.origin, lib=STATIC.includes(url.hostname);
  if(req.method==='POST'&&own&&url.pathname.endsWith('/share')){
    e.respondWith((async()=>{
      const form=await req.formData(), c=await caches.open('quaderno-share');
      const files=form.getAll('files').filter(f=>f.size), base=new URL('__share/'+Date.now()+'/',self.registration.scope).href;
      for(const [i,f] of files.entries())await c.put(base+i,new Response(f,{headers:{'Content-Type':f.type}}));
      await c.put(base+'meta',new Response(JSON.stringify({
        title:form.get('title'),text:form.get('text'),url:form.get('url'),files:files.map(f=>({name:f.name,type:f.type}))
      })));
      return Response.redirect(new URL('./?shared=1',self.registration.scope).href,303);
    })());
    return;
  }
  if(req.method!=='GET'||(!own&&!lib))return; // Google Drive e login passano sempre dalla rete
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const saved=await cache.match(req,{ignoreSearch:own});
    if(lib&&saved)return saved;
    try{
      const res=await fetch(req,own?{cache:'no-cache'}:{});
      if(res.ok||res.type==='opaque')cache.put(req,res.clone());
      return res;
    }catch(err){
      if(saved)return saved;
      throw err;
    }
  })());
});
