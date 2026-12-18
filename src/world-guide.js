/* An orientation layer over canonical names; no new IDs or career state. */
(function(g){'use strict';const world=g.TLMeridian||require('./meridian'),regions=world.countries,esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),norm=v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const rows=regions.flatMap(c=>[{type:'Country',name:c.name,c,t:null},...[...c.places,...(c.towns||[])].flatMap(t=>[{type:t.capital?'Capital city':'Settlement',name:t.name,c,t},...c.members.filter(m=>m.home===t.id).map(m=>({type:'Football club',name:m.name,c,t}))])]);
function search(q){const needle=norm(q.trim());return needle?rows.filter(r=>norm(r.name).includes(needle)||r.type==='Country'&&r.c.code.toLowerCase()===needle).sort((a,b)=>Number(norm(b.name)===needle)-Number(norm(a.name)===needle)):[];}
/* Each nation's flag is drawn from its own spec: bands, a canton and one emblem.
   The audit at the bottom of this block is the point: a flag that puts a black star on a black
   band, or a crescent whose cut takes the wrong colour, is a drawing mistake, not a choice. */
const FW=30,FH=20;
function starPts(x,y,r){let p='';for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.42:r;p+=(i?' ':'')+(x+rr*Math.cos(a)).toFixed(2)+','+(y+rr*Math.sin(a)).toFixed(2);}return p;}
function star(x,y,r,fill){return `<polygon points="${starPts(x,y,r)}" fill="${fill}"/>`;}
function hexRgb(v){const m=String(v||'#000').replace('#','');const f=m.length===3?m.split('').map(x=>x+x).join(''):m;return [0,2,4].map(i=>parseInt(f.slice(i,i+2),16)||0);}
function flagLum(v){const [r,g,b]=hexRgb(v).map(x=>{const c=x/255;return c<=0.03928?c/12.92:((c+0.055)/1.055)**2.4;});return 0.2126*r+0.7152*g+0.0722*b;}
function flagContrast(a,b){const l1=flagLum(a),l2=flagLum(b);return (Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);}
/* the field as rectangles, in drawing order - the audit and the emblem both read it */
function flagField(f){
  const out=[];
  if(f.stripes&&f.bands&&f.bands.length===2){const n=f.dir==='v'?5:7;
    for(let i=0;i<n;i++)out.push(f.dir==='v'?{x:i*FW/n,y:0,w:FW/n,h:FH,fill:f.bands[i%2]}:{x:0,y:i*FH/n,w:FW,h:FH/n,fill:f.bands[i%2]});
    return out;}
  if(f.bands&&f.bands.length){
    /* real flags are rarely equal thirds: Spain is 1:2:1, Colombia 2:1:1, Portugal 2:3 */
    const n=f.bands.length,w=(f.weights&&f.weights.length===n)?f.weights:f.bands.map(()=>1),total=w.reduce((a,b)=>a+b,0);
    let acc=0;
    f.bands.forEach((col,i)=>{const size=(f.dir==='v'?FW:FH)*w[i]/total;
      out.push(f.dir==='v'?{x:acc,y:0,w:size,h:FH,fill:col}:{x:0,y:acc,w:FW,h:size,fill:col});
      acc+=size;});
    return out;}
  return [{x:0,y:0,w:FW,h:FH,fill:f.bg||'#2f7d4f'}];
}
function fieldAt(f,x,y){const r=flagField(f).filter(q=>x>=q.x-1e-6&&x<=q.x+q.w+1e-6&&y>=q.y-1e-6&&y<=q.y+q.h+1e-6);return r.length?r[r.length-1].fill:(f.bg||'#2f7d4f');}
function emblemSpot(f){
  if(Array.isArray(f.emblemAt))return f.emblemAt;
  if(f.emblemPos==='hoist')return [7.6,10];
  if(f.emblemPos==='canton')return [6.5,5];
  if(f.emblemPos==='fly')return [22.4,10];
  return [15,10];
}
function flagSvg(c){const f=c.flag||{bg:'#2f7d4f'};
  const rects=flagField(f);
  let s=rects.map(r=>`<rect x="${r.x.toFixed(2)}" y="${r.y.toFixed(2)}" width="${(r.w+0.01).toFixed(2)}" height="${(r.h+0.01).toFixed(2)}" fill="${r.fill}"/>`).join('');
  if(f.canton){s+=`<rect width="13" height="10" fill="${f.canton}"/>`;
    if(f.emblem==='stars')for(const [x,y] of [[3,3],[8,3],[5.5,6],[2,8],[9,8]])s+=star(x,y,1.4,f.emblemColor||'#f4efe4');}
  else if(f.emblem){const c1=f.emblemColor||'#fff',[ex,ey]=emblemSpot(f),under=fieldAt(f,ex,ey);
    if(f.emblem==='star')s+=star(ex,ey,Number(f.emblemR)||5,c1);
    else if(f.emblem==='disc')s+=`<circle cx="${ex}" cy="${ey}" r="4.6" fill="${c1}"/>`;
    else if(f.emblem==='crescent'){
      /* the cut is the field it sits on, not a guessed cream; the mouth opens toward the fly */
      s+=`<circle cx="${ex}" cy="${ey}" r="5" fill="${c1}"/><circle cx="${(ex+2.6).toFixed(2)}" cy="${ey}" r="4.2" fill="${under}"/>`;
      if(f.inner)s+=star(ex+2.9,ey,2,f.inner);}
    else if(f.emblem==='cross'){
      /* a centred cross is England; a Nordic cross sits toward the hoist, and may be fimbriated */
      const x=f.crossStyle==='centred'?(FW-4.4)/2:9.8;
      if(f.crossEdge){s+=`<rect x="${(x-1.4).toFixed(2)}" y="0" width="7.2" height="${FH}" fill="${f.crossEdge}"/><rect x="0" y="6.4" width="${FW}" height="7.2" fill="${f.crossEdge}"/>`;}
      s+=`<rect x="${x.toFixed(2)}" y="0" width="4.4" height="${FH}" fill="${c1}"/><rect x="0" y="7.8" width="${FW}" height="4.4" fill="${c1}"/>`;}
    else if(f.emblem==='bar'){
      /* script-and-sword flags read as a bright band across the field at this size */
      s+=`<rect x="${(ex-9).toFixed(2)}" y="${(ey-1.2).toFixed(2)}" width="14.6" height="2.4" rx="1" fill="${c1}"/><path d="M${(ex+5.6).toFixed(2)} ${(ey-1.6).toFixed(2)}l3.6 1.6-3.6 1.6Z" fill="${c1}"/><rect x="${(ex-9).toFixed(2)}" y="${(ey+1.9).toFixed(2)}" width="10" height="1.1" rx=".5" fill="${c1}" opacity=".85"/>`;}
    else if(f.emblem==='leaf')s+=`<path d="M${ex} ${(ey-7).toFixed(2)}c3.2 2.4 4.4 5.2 4.4 7.4 0 3-2 5.4-4.4 6.6-2.4-1.2-4.4-3.4-4.4-6.6 0-2.2 1.2-5 4.4-7.4z" fill="${c1}"/>`;
    else if(f.emblem==='wheel')s+=`<circle cx="${ex}" cy="${ey}" r="4.6" fill="none" stroke="${c1}" stroke-width="1.3"/><path d="M${ex} ${ey-4.6}v9.2M${ex-4.6} ${ey}h9.2M${(ex-3.3).toFixed(2)} ${(ey-3.3).toFixed(2)}l6.6 6.6M${(ex+3.3).toFixed(2)} ${(ey-3.3).toFixed(2)}l-6.6 6.6" stroke="${c1}" stroke-width="1"/>`;
    else if(f.emblem==='diamond'){s+=`<polygon points="${ex},${(ey-6.6).toFixed(2)} ${(ex+7.4).toFixed(2)},${ey} ${ex},${(ey+6.6).toFixed(2)} ${(ex-7.4).toFixed(2)},${ey}" fill="${c1}"/>`;
      if(f.inner)s+=`<circle cx="${ex}" cy="${ey}" r="3" fill="${f.inner}"/>`;}
    else if(f.emblem==='sun'){s+=`<circle cx="${ex}" cy="${ey}" r="3.4" fill="${c1}"/>`;
      for(let i=0;i<8;i++){const a=i*Math.PI/4;s+=`<circle cx="${(ex+Math.cos(a)*5).toFixed(2)}" cy="${(ey+Math.sin(a)*5).toFixed(2)}" r=".8" fill="${c1}"/>`;}}}
  return `<svg viewBox="0 0 ${FW} ${FH}" aria-hidden="true" focusable="false"><title>${esc(c.name)}</title>${s}</svg>`;}
/* The accuracy pass, as code rather than a promise: geometry and contrast, per nation. */
function flagAudit(c){
  const f=c.flag||{bg:'#2f7d4f'},issues=[];
  if(!c.flag)issues.push('no flag specification');
  const rects=flagField(f);
  for(const r of rects)if(r.w<=0||r.h<=0||r.x<0||r.y<0||r.x+r.w>FW+0.01||r.y+r.h>FH+0.01)issues.push('a band falls outside the canvas');
  if(f.canton&&(f.canton===f.bands?.[0]))issues.push('the canton is the same colour as the field');
  if(f.emblem&&!f.canton){
    const [ex,ey]=emblemSpot(f),under=fieldAt(f,ex,ey),ink=f.emblemColor||'#ffffff';
    const need=f.emblem==='wheel'?1.6:1.9;
    if(flagContrast(ink,under)<need)issues.push(`the ${f.emblem} does not read against ${under}`);
    if(ex<4.5||ex>FW-4.5||ey<4.5||ey>FH-4.5)issues.push('the emblem is too close to the edge');
  }
  if(f.inner&&!['diamond','crescent'].includes(f.emblem))issues.push('an inner mark with nothing to sit in');
  if(f.emblem&&!f.canton){
    const [ex,ey]=emblemSpot(f);
    /* an emblem sitting exactly on the join between two bands is cut in half by the seam */
    for(const r of rects)for(const q of rects){
      if(r===q||r.fill===q.fill)continue;
      if(Math.abs(r.x-q.x)>0.01&&Math.abs(ex-r.x)<2.2)issues.push('the emblem straddles a band edge');
      if(Math.abs(r.y-q.y)>0.01&&Math.abs(ey-r.y)<2.2)issues.push('the emblem straddles a band edge');
    }
  }
  return [...new Set(issues)];
}
function flag(c){return `<i class="guide-flag" aria-hidden="true">${flagSvg(c)}</i>`;}
function badge(c,t){const i=c.places.indexOf(t),initials=t.club.name.split(' ').map(x=>x[0]).slice(0,3).join('');return `<i class="guide-crest" style="--h:${(164+regions.indexOf(c)*137+i*39)%360}" aria-hidden="true">${esc(initials)}</i>`;}
function jump(c,t,inner){return `<button class="guide-jump" data-guide-country="${esc(c.code)}" data-guide-place="${esc(t?.id||'')}">${inner}</button>`;}
function club(n,name){const c=regions.find(x=>x.name===n),t=c?.places.find(x=>x.id===c.members.find(m=>m.name===name)?.home);if(!t)return esc(name);return `<button class="guide-jump" data-world-club="${esc(name)}" data-guide-country="${esc(c.code)}" data-guide-place="${esc(t.id)}">${badge(c,t)}<span>${esc(name)}<small>${esc(t.name)} · ${esc(c.code)}</small></span></button>`;}
function results(q){const matches=search(q);return matches.slice(0,12).map(r=>r.type==='Football club'?`<button class="guide-jump" data-world-club="${esc(r.name)}">${badge(r.c,r.t)}<span><small>${esc(r.type)} · ${esc(r.c.name)}</small>${esc(r.name)}</span></button>`:jump(r.c,r.t,`${flag(r.c)}<span><small>${esc(r.type)} · ${esc(r.c.name)}</small>${esc(r.name)}</span>`)).join('')||(q.trim()?'<p>No matching country, settlement or founding club.</p>':'');}
function passport(code,place){const c=regions.find(x=>x.code===code)||regions[0],t=c.places.find(x=>x.id===place)||c.places[0];return `<section class="world-passport"><small>TOUCHLINE FIELD GUIDE</small><h2>Where am I?</h2><div class="world-chain"><div>${flag(c)}<span><small>Country · ${esc(c.continent)}</small><strong>${esc(c.name)}</strong></span></div><div><i aria-hidden="true">⌖</i><span><small>${t.capital?'Capital city':'Settlement'}</small><strong>${esc(t.name)}</strong></span></div><div>${badge(c,t)}<span><small>Local football clubs</small><strong>${c.members.filter(m=>m.home===t.id).map(m=>`<button class="guide-inline-link" data-world-club="${esc(m.name)}">${esc(m.name)}</button>`).join(' · ')}</strong></span></div></div><p><b>${esc(t.club.name)}</b> plays in ${esc(t.name)}, ${t.capital?'the capital of':'in'} ${esc(c.name)}.</p><label>Look up a name<input data-guide-search type="search" placeholder="Country, town or club" autocomplete="off"></label><div class="guide-results" aria-live="polite"></div></section>`;}
/* The atlas opens on the countries, not on a poster: a browsable index first, the map as the enhancement. */
function atlas(s,ui={}){const W=g.TLManagerLife,a=W.atlas,list=a.countries,view=ui.view==='map'?'map':'list',chosen=list.find(c=>c.code===ui.code)||list.find(c=>c.name===s?.profile?.nation)||list[0],season=g.TLTurnover?.season?g.TLTurnover.season(s.day):null,major=n=>!!(g.TLFASeason?.major?.(s,n,season)),clubs=c=>c.members.length;
 const head=`<header class="atlas-head"><div><small>TOUCHLINE FIELD GUIDE</small><h2>Football atlas</h2><p>${list.length} nations · ${list.reduce((n,c)=>n+clubs(c),0)} registered clubs · ${a.continents.length} continents</p></div><div class="atlas-view" role="group" aria-label="Show the atlas as"><button type="button" data-atlas-view="list" aria-pressed="${view==='list'}">Countries</button><button type="button" data-atlas-view="map" aria-pressed="${view==='map'}">Map</button></div></header>`;
 const search=`<label class="atlas-search">Look up a name<input data-guide-search type="search" placeholder="Country, town or club" autocomplete="off"></label><div class="guide-results" aria-live="polite"></div>`;
 if(view==='map'){const c=chosen,t=c.places.find(x=>x.id===ui.town)||c.places[0];return `<section class="atlas-screen">${head}${search}<div class="atlas-map-view"><p class="atlas-pick"><small>COUNTRY</small><b>${esc(c.name)}</b> · ${esc(c.continent)} · capital ${esc(c.capital)}<button type="button" class="atlas-back" data-atlas-view="list">Back to all ${list.length} countries</button></p>${passport(c.code,t.id)}${g.TLAtlasMap.mapView(c.code,t.id)}</div><article class="org-agenda atlas-country"><h3>${esc(c.name)}</h3><p>${esc(c.association)}${major(c.name)?' · Major domestic association':''}</p><dl class="atlas-facts"><div><dt>Continental competition</dt><dd>${esc(a.continents.find(k=>k.name===c.continent)?.competition||'Not recorded')}</dd></div><div><dt>League</dt><dd><button type="button" class="guide-inline-link" data-world-league="${esc(c.name)}">Open the ${esc(c.name)} competition</button></dd></div><div><dt>Registered clubs</dt><dd>${clubs(c)} across ${c.places.length} ${c.places.length===1?'settlement':'settlements'}</dd></div></dl>${c.places.map(t=>`<p><b>${esc(t.name)}</b>${t.capital?' · capital':''} · ${c.members.filter(m=>m.home===t.id).map(m=>`<button class="guide-inline-link" data-world-club="${esc(m.name)}">${esc(m.name)}</button>`).join(' · ')||'No founding club'}</p>`).join('')}${a.rivalries.filter(r=>r.clubs.includes(c.places[0].club.id)).map(r=>`<p><small>Rivalry</small> ${esc(r.name)}: ${r.clubs.map(id=>(c.members.find(m=>m.id===id)||{name:id}).name).join(' v ')} · ${esc(r.nature)}</p>`).join('')}</article><article class="org-agenda"><h3>Competition blueprint</h3><p>Divisions: ${a.divisions.join(' · ')}</p><p>Domestic competitions: ${a.domestic.join(' · ')}</p><p>Global competitions: ${a.global.join(' · ')}</p><p>Foundation ${a.version} · three planned divisions of 16 per country. The full 960-club pyramid is a target, not the current field.</p></article></section>`;}
 const byContinent=a.continents.map(k=>({k,items:list.filter(c=>c.continent===k.name)})).filter(g=>g.items.length);
 return `<section class="atlas-screen">${head}${search}<nav class="atlas-filters" aria-label="Filter by continent"><button type="button" data-atlas-continent="" aria-pressed="true">All ${list.length}</button>${byContinent.map(g=>`<button type="button" data-atlas-continent="${esc(g.k.name)}" aria-pressed="false">${esc(g.k.name)} ${g.items.length}</button>`).join('')}</nav><div class="atlas-index" data-atlas-list>${byContinent.map(g=>`<section class="atlas-group" data-continent="${esc(g.k.name)}"><h3>${esc(g.k.name)}<small>${esc(g.k.competition)}</small></h3><ul>${g.items.map(c=>`<li class="atlas-row"><span class="atlas-flag">${flag(c)}</span><button type="button" class="atlas-name" data-atlas-choose="${esc(c.code)}">${esc(c.name)}</button><small class="atlas-meta">${esc(c.code)} · capital ${esc(c.capital)}</small><span class="atlas-clubs">${clubs(c)} clubs</span>${major(c.name)?'<b class="atlas-major">Major league</b>':''}<button type="button" class="atlas-league" data-world-league="${esc(c.name)}">League</button></li>`).join('')}</ul></section>`).join('')}</div></section>`;}
const api={search,flag,flagSvg,flagField,flagAudit,flagContrast,badge,club,results,passport,atlas};g.TLWorldGuide=api;if(typeof module!=='undefined')module.exports=api;})(typeof window==='undefined'?globalThis:window);
