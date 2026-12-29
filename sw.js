const CACHE='alif-v3';
const FILES=['./','./index.html','./icon.svg','./icon.png','./manifest.webmanifest',...Array.from({length:28},(_,i)=>'./audio/v3/'+String(i+1).padStart(2,'0')+'.mp3')];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('alif-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
async function serve(req){
 if(req.mode==='navigate'){
  try{const response=await fetch(req);if(response.ok)return response}catch(e){}
  const offline=await caches.match('./');if(offline)return offline
 }
 const cached=await caches.match(req);
 if(!cached)return fetch(req);
 const range=req.headers.get('range');
 if(!range)return cached;
 // Safari requests byte ranges for audio. Honour ranges even when the MP3 is cached offline.
 const parts=/^bytes=(\d*)-(\d*)$/.exec(range);
 if(!parts)return fetch(req);
 const bytes=await cached.arrayBuffer(),len=bytes.byteLength;
 let start=parts[1]?Number(parts[1]):Math.max(0,len-Number(parts[2]));
 let end=parts[1]&&parts[2]?Math.min(len-1,Number(parts[2])):len-1;
 if(start<0||start>=len||end<start)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+len}});
 return new Response(bytes.slice(start,end+1),{status:206,headers:{'Content-Type':cached.headers.get('Content-Type')||'audio/mpeg','Content-Length':String(end-start+1),'Content-Range':'bytes '+start+'-'+end+'/'+len,'Accept-Ranges':'bytes'}});
}
self.addEventListener('fetch',e=>{if(e.request.method==='GET'&&new URL(e.request.url).origin===self.location.origin)e.respondWith(serve(e.request))});
