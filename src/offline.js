(function(){
  if(!window.location)return;
  let status='Preparing offline copy…';
  const show=text=>{status=text;document.querySelectorAll('[data-offline-status]').forEach(el=>el.textContent=text);};
  window.TLOffline={status:()=>status};
  if(location.protocol==='file:'){show('Local offline copy');return;}
  if(!('serviceWorker' in navigator)||!window.isSecureContext){show('Offline reopening unavailable in this browser');return;}
  // A cached shell must never outlive its build, but a first visit must not reload itself either.
  // If the page was already controlled when it loaded, a new worker taking over means the copy on
  // screen may be stale, so reload once per build. On an uncontrolled page the worker is claiming a
  // page that was served from the network a moment ago: nothing is stale, so nothing reloads.
  const build=document.querySelector('meta[name="tl-build"]')?.content||'';
  const wasControlled=!!navigator.serviceWorker?.controller;
  let reloaded=false;
  navigator.serviceWorker?.addEventListener?.('controllerchange',()=>{
    if(reloaded||!build||!wasControlled)return;
    try{if(sessionStorage.getItem('tl.shell')===build)return;sessionStorage.setItem('tl.shell',build);}catch{}
    reloaded=true;location.reload();
  });
  async function register(){try{
    const r=await navigator.serviceWorker.register('./offline-worker.js?v='+encodeURIComponent(build),{updateViaCache:'none'});
    const check=()=>{if(r.active?.state==='activated')show('Ready to reopen offline');else if(r.installing?.state==='redundant'||!(r.installing||r.active||r.waiting))show('Offline copy unavailable · reopen online to retry');};
    r.installing?.addEventListener('statechange',check);
    r.addEventListener('updatefound',()=>r.installing?.addEventListener('statechange',check));
    check();
    await navigator.serviceWorker.ready;show('Ready to reopen offline');
  }catch{show('Offline copy unavailable · reopen online to retry');}}
  register();
})();
