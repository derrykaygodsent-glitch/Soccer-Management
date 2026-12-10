// Only cache the self-contained public game. Never intercept cloud APIs or store career data.
const prefix = 'touchline-shell-', cacheName = prefix + 'a0e6b1c624bd4561afea';
const shell = new URL('./index.html', self.registration.scope).href;
self.addEventListener('install', event => event.waitUntil((async () => {
  const page = await fetch(shell, {cache:'reload'});
  if (!page.ok || !page.headers.get('content-type')?.includes('text/html') || !(await page.clone().text()).includes('id="matchScreen"')) throw Error('Game download incomplete');
  await (await caches.open(cacheName)).put(shell,page);
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  await Promise.all((await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const u=new URL(event.request.url);
  if(event.request.mode!=='navigate'||event.request.method!=='GET'||u.origin!==self.location.origin||![new URL('./',shell).pathname,new URL(shell).pathname].includes(u.pathname))return;
  event.respondWith((async()=>{
    // Network first. The installed copy is the fallback for a dead signal, never the first
    // answer, so a browser can no longer keep showing an older deploy than the one that is live.
    try{
      const fresh=await fetch(event.request,{cache:'no-cache'});
      if(!fresh.ok||!fresh.headers.get('content-type')?.includes('text/html'))return fresh;
      const text=await fresh.clone().text();
      if(text.includes('id="matchScreen"'))await (await caches.open(cacheName)).put(shell,fresh.clone());
      return fresh;
    }catch{
      const page=await (await caches.open(cacheName)).match(shell);
      return page||Response.error();
    }
  })());
});
