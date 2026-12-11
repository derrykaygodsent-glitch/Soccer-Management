/* One career, six ambitions. This desk never simulates a different world. */
(function(g){'use strict';
const W=g.TLManagerLife,{esc,art,icon}=g.TLClubUI,AMB=g.TLAmbitions;
const steps=['Personal','Appearance'];
const JOURNEY=['Starting ambition','Create manager','Starting circumstances','Confirm and start'];
const hairStyles=['Short crop','Buzz cut','Swept','Bun'];
const defaults={name:'',age:28,gender:'Male',nation:W.atlas.countries[0].name,job:'Unemployed',marital:'Single',children:[],skin:'Brown',face:'Oval',hair:'Short crop',beard:'None',height:174,build:'Medium',attire:'Track jacket',accessory:'None'};
const beardStyles=['None','Stubble','Moustache','Goatee','Beard'];
const kit={Blazer:'#364361','Training top':'#347c77','Track jacket':'#16494e'};
const marks={Unemployed:'search','Former footballer':'ball','Corporate official':'case','Community coach':'cone',Single:'star',Married:'heart'};
const field=(key,title,value,attrs)=>`<label>${title}<input name="${key}" value="${esc(value)}" ${attrs}></label>`;
const button=(cmd,text,extra='')=>`<button type="button" data-entry="${cmd}" ${extra}>${text}</button>`;
/* The Touchline mark, straight from the in-game header sprite. */
function mark(size,cls=''){return `<span class="entry-mark ${cls}" style="width:${size}px;height:${size}px;border-radius:${Math.round(size*.24)}px"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#tl-i-mark"/></svg></span>`;}
/* The manager, drawn as a shaded bust: skin lights and shadows, real eyelids,
   hair with volume, a jacket with lapels and the club pin. */
let portraitTag=0;
const SKIN={
 Light:{base:'#f1c7a6',shade:'#d5a381',deep:'#b7825f',light:'#fde3cb',lip:'#c17f6c',brow:'#7a5433'},
 Tan:{base:'#c8956e',shade:'#a97752',deep:'#875c3e',light:'#dfb492',lip:'#965f4c',brow:'#523424'},
 Brown:{base:'#9f6a45',shade:'#815232',deep:'#653e24',light:'#b9835e',lip:'#794533',brow:'#3b2617'},
 Deep:{base:'#6b4434',shade:'#523026',deep:'#3c2318',light:'#845848',lip:'#3f241b',brow:'#281912'}};
const JACKET={Blazer:{a:'#4a5875',b:'#283146',lapel:'#333e57'},'Training top':{a:'#40938b',b:'#235b58',lapel:'#2d7a74'},'Track jacket':{a:'#1e5f64',b:'#113c40',lapel:'#175256'}};
const HEAD={Oval:'M110 46c26 0 48 20 48 54 0 24-8 48-22 62-10 10-18 16-26 16s-16-6-26-16c-14-14-22-38-22-62 0-34 22-54 48-54Z',
 Round:'M110 48c28 0 50 22 50 56 0 26-10 50-24 62-8 7-17 12-26 12s-18-5-26-12c-14-12-24-36-24-62 0-34 22-56 50-56Z',
 Square:'M110 46c27 0 48 20 49 52 1 22-4 42-14 56-8 11-20 18-35 18s-27-7-35-18c-10-14-15-34-14-56 1-32 22-52 49-52Z'};
const HAIR={
 'Short crop':(h)=>`<path d="M60 106C57 68 80 46 110 46s53 22 51 62c-4-16-9-26-16-34-7 8-17 13-29 14-12 1-24-3-34-10-9 6-17 16-22 28Z" fill="${h}"/><path d="M148 64c9 8 13 20 13 34-3-12-7-21-13-27Z" fill="#000" opacity=".22"/>`,
 'Buzz cut':(h)=>`<path d="M63 104C60 70 80 50 110 50s51 20 48 54c-4-15-11-26-19-32-8 6-17 9-29 9s-21-3-29-9c-8 6-15 17-19 32Z" fill="${h}"/><path d="M64 98c2-24 19-40 46-40s44 16 46 40c-6-13-15-22-25-25-14 5-28 5-42 0-10 3-19 12-25 25Z" fill="#000" opacity=".16"/>`,
 Swept:(h)=>`<path d="M57 110C51 64 78 42 112 42c33 0 55 22 51 64-4-17-10-29-18-37-8 14-22 22-40 24-16 1-30-3-40-12-4 5-6 12-8 29Z" fill="${h}"/><path d="M76 60c11-9 24-13 38-13-12 6-21 14-26 24-4-4-8-8-12-11Z" fill="#6b5540" opacity=".3"/>`,
 Bun:(h)=>`<circle cx="154" cy="68" r="15" fill="${h}"/><path d="M61 108C58 70 80 48 110 48s52 22 50 60c-4-15-9-25-16-32-7 8-17 13-29 14-12 1-24-3-34-10-8 6-16 15-20 28Z" fill="${h}"/>`};
/* Facial hair is drawn on the face, not added as a decal: a jaw band for a beard,
   a lip line for a moustache, a chin patch for a goatee. Lips paint over it. */
const BEARD='M62 110c1 34 19 64 48 78 29-14 47-44 48-78-10 26-24 40-34 44-5 3-9 4-14 4s-9-1-14-4c-10-4-24-18-34-44Z';
const GOATEE='M98 166c1 13 6 21 12 25 6-4 11-12 12-25-8 5-16 5-24 0Z';
const LIPLINE='M93 150q8-7 17-2 9-5 17 2-5 8-17 8t-17-8Z';
function facial(style,h,k){
 if(style==='Stubble')return {base:`<path d="${BEARD}" fill="${k.deep}" opacity=".26"/><path d="${LIPLINE}" fill="${k.deep}" opacity=".16"/>`,top:''};
 if(style==='Moustache')return {base:'',top:`<path d="${LIPLINE}" fill="${h}" opacity=".95"/>`};
 if(style==='Goatee')return {base:`<path d="${GOATEE}" fill="${h}"/>`,top:`<path d="${LIPLINE}" fill="${h}" opacity=".95"/>`};
 if(style==='Beard')return {base:`<path d="${BEARD}" fill="${h}"/>`,top:`<path d="${LIPLINE}" fill="${h}"/>`};
 return {base:'',top:''};}
function portrait(p,bust){
 const u=++portraitTag,k=SKIN[p.skin]||SKIN.Brown,jk=JACKET[p.attire]||JACKET['Track jacket'],style=p.hair||'Short crop',face=HEAD[p.face]||HEAD.Oval,h=`url(#hair${u})`;
 const fh=facial(p.beard,h,k);
 const view=bust==='head'?'52 34 116 152':bust?'34 24 152 218':'0 0 220 300';
 const wide=p.build==='Broad'?8:p.build==='Lean'?-7:0;
 return `<svg viewBox="${view}" role="img" aria-label="Manager illustration">
 <defs>
  <linearGradient id="jk${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${jk.a}"/><stop offset="1" stop-color="${jk.b}"/></linearGradient>
  <linearGradient id="lap${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${jk.lapel}"/><stop offset="1" stop-color="${jk.b}"/></linearGradient>
  <linearGradient id="hair${u}" x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#4d3c2d"/><stop offset=".4" stop-color="#2c241e"/><stop offset="1" stop-color="#191411"/></linearGradient>
  <linearGradient id="neck${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.shade}"/><stop offset=".55" stop-color="${k.shade}"/><stop offset="1" stop-color="${k.deep}"/></linearGradient>
  <radialGradient id="face${u}" cx=".35" cy=".28" r=".85"><stop offset="0" stop-color="${k.light}"/><stop offset=".52" stop-color="${k.base}"/><stop offset="1" stop-color="${k.shade}"/></radialGradient>
 </defs>
 <path fill="url(#jk${u})" d="M4 300c2-44 26-68 64-78l20-4h${44+wide*2}l20 4c38 10 62 34 64 78Z"/>
 <path d="M90 138c-1 34 1 62 5 78 2 8 6 12 15 12s13-4 15-12c4-16 6-44 5-78Z" fill="url(#neck${u})"/>
 <path d="M110 178c9 0 17-6 25-16-6 13-15 21-25 21s-19-8-25-21c8 10 16 16 25 16Z" fill="${k.deep}" opacity=".42"/>
 <path d="M95 152c0 18 1 32 3 44M125 152c0 18-1 32-3 44" stroke="${k.deep}" stroke-width="2.4" opacity=".12" fill="none" stroke-linecap="round"/>
 <path fill="#dbe3d6" d="M92 200c6 9 12 12 18 12s12-3 18-12l10 24-28 38-28-38Z"/>
 <path fill="#c9d2c6" d="M92 200l-11 9 14 11 6-20Zm36 0l11 9-14 11-6-20Z"/>
 <path fill="url(#lap${u})" d="M92 200 72 190l-14 32 32 58 2-80Zm36 0 20-10 14 32-32 58-2-80Z"/>
 <path d="M92 200l-14 10 16 8Zm36 0l14 10-16 8Z" fill="#ffffff18"/>
 <g transform="translate(147 236)"><rect width="14" height="14" rx="4" fill="#d7f889"/><path d="M3.4 4.6h7.6l-.8 1.7H2.6Zm3 2.3h2.1l-1.9 3.6H4.4Zm2.6 1.7h2l-1 2h-2Z" fill="#101a08"/></g>
 <path d="${face}" fill="url(#face${u})"/>
 <path d="M63 103c-7 2-9 10-6 17 2 6 7 9 12 8" fill="${k.base}" stroke="${k.shade}" stroke-width="1.3"/>
 <path d="M157 103c7 2 9 10 6 17-2 6-7 9-12 8" fill="${k.base}" stroke="${k.shade}" stroke-width="1.3"/>
 <path d="M61 106c-2 6-1 11 2 14M159 106c2 6 1 11-2 14" stroke="${k.deep}" stroke-width="1.6" opacity=".5" fill="none"/>
 <path d="M158 100c0 24-8 48-22 62-6 6-12 11-18 14 14-4 24-12 32-24 8-12 12-28 12-46 0-19-6-34-17-44 9 7 13 22 13 38Z" fill="${k.shade}" opacity=".42"/>
 ${fh.base}
 <path d="M84 86c6-4 14-5 20-3" stroke="${k.light}" stroke-width="2.6" opacity=".3" fill="none" stroke-linecap="round"/>
 <path d="M104 116c-2 8-2 16 1 21" stroke="${k.shade}" stroke-width="3" fill="none" stroke-linecap="round" opacity=".5"/>
 <path d="M116 118c1 7 1 14-1 19" stroke="${k.light}" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".45"/>
 <path d="M102 141q6 5 13 1" stroke="${k.deep}" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".42"/>
 <path d="M110 147v5" stroke="${k.shade}" stroke-width="2" opacity=".3"/>
 <path d="M75 100q13-7 26-3" stroke="${k.brow}" stroke-width="4.2" fill="none" stroke-linecap="round"/>
 <path d="M145 100q-13-7-26-3" stroke="${k.brow}" stroke-width="4.2" fill="none" stroke-linecap="round"/>
 <path d="M77 112q11-7 22 0-11 8-22 0Z" fill="#f8f2ea"/>
 <path d="M143 112q-11-7-22 0 11 8 22 0Z" fill="#f8f2ea"/>
 <circle cx="88" cy="112" r="5.1" fill="#4a3125"/><circle cx="88" cy="112" r="2.5" fill="#150e0a"/><circle cx="89.6" cy="110.4" r="1.3" fill="#fff" opacity=".9"/>
 <circle cx="132" cy="112" r="5.1" fill="#4a3125"/><circle cx="132" cy="112" r="2.5" fill="#150e0a"/><circle cx="133.6" cy="110.4" r="1.3" fill="#fff" opacity=".9"/>
 <path d="M77 112q11-7 22 0" stroke="#2b1e18" stroke-width="2.4" fill="none" stroke-linecap="round"/>
 <path d="M143 112q-11-7-22 0" stroke="#2b1e18" stroke-width="2.4" fill="none" stroke-linecap="round"/>
 <path d="M76 105q11-5 22-1" stroke="${k.shade}" stroke-width="1.8" fill="none" opacity=".4"/>
 <path d="M144 105q-11-5-22-1" stroke="${k.shade}" stroke-width="1.8" fill="none" opacity=".4"/>
 <path d="M96 155q14-5 28 0-6 13-14 13t-14-13Z" fill="${k.lip}"/>
 <path d="M96 155q14 4 28 0" stroke="${k.deep}" stroke-width="1.5" fill="none" opacity=".5"/>
 <path d="M104 163q6 3 12 0" stroke="${k.light}" stroke-width="2" fill="none" opacity=".45" stroke-linecap="round"/>
 <path d="M100 180q10 4 20 0" stroke="${k.shade}" stroke-width="1.8" fill="none" opacity=".22"/>
 ${fh.top}
 ${(HAIR[style]||HAIR['Short crop'])(h)}
 <path d="M62 96c14 8 30 11 48 9 5 0 9-1 13-2-16 6-34 8-50 3-5-2-9-5-11-10Z" fill="#000" opacity=".14"/>
 ${p.accessory==='Glasses'?'<g fill="#eaf4ff" fill-opacity=".12" stroke="#1d2733" stroke-width="2.4"><rect x="72" y="102" width="30" height="22" rx="8"/><rect x="118" y="102" width="30" height="22" rx="8"/><path d="M102 111h16M72 108l-9-4M148 108l9-4" fill="none"/></g>':''}
 <path d="M62 104c1-32 21-52 47-52" stroke="#f2ffe9" stroke-width="2.4" opacity=".2" fill="none" stroke-linecap="round"/>
 <path d="M38 270c9-24 25-38 45-45" stroke="#f2ffe9" stroke-width="2" opacity=".14" fill="none"/>
 </svg>`;}
/* Picture tiles: the art carries the choice, the words carry the meaning. */
const tile=(cmd,image,eyebrow,title,line,glyph)=>`<button type="button" class="entry-path" data-entry="${cmd}">${art(image)}<span class="entry-path-copy"><small>${eyebrow}</small><b>${title}</b><span>${line}</span></span><i class="entry-path-mark" aria-hidden="true">${icon(glyph)}</i></button>`;
function visualChoice(key,title,values,p){const swatches=['#f0c4a3','#c18b66','#98603f','#623d30'];
 return `<fieldset class="look-picker"><legend>${title}</legend><div style="--n:${values.length}">${values.map((v,i)=>`<label><input type="radio" name="${key}" value="${esc(v)}" ${p[key]===v?'checked':''}><span class="look-tile">${key==='skin'?`<i class="skin-sample" style="background:${swatches[i]}"></i>`:['face','hair','beard','accessory'].includes(key)?portrait({...p,[key]:v},'head'):icon(marks[v]||'team')}<b>${esc(v)}</b><i class="look-tick">✓</i></span></label>`).join('')}</div></fieldset>`;}
/* Text chips for short lists: no native dropdowns in the studio. */
function chips(key,title,values,p){return `<fieldset class="look-picker look-chips"><legend>${title}</legend><div>${values.map(v=>`<label><input type="radio" name="${key}" value="${esc(v)}" ${p[key]===v?'checked':''}><span class="look-tile"><b>${esc(v)}</b><i class="look-tick">✓</i></span></label>`).join('')}</div></fieldset>`;}
function open({panel,slots,enter,create,skipIdent}){let ambition='own',circ={money:'steady',home:'rented'},path='found',p={},step=0,screen='',generation=0,preview='',region='',showTimer=0;
 const start=document.getElementById('careerStart');
 const buttons=document.querySelectorAll('[data-fullscreen]');
 function displayState(){for(const b of buttons){b.hidden=!document.fullscreenEnabled;b.textContent=document.fullscreenElement?'Exit full screen':'Full screen';}}
 displayState();document.addEventListener('fullscreenchange',displayState);
 for(const b of buttons)b.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{b.textContent='Use the new tab link ';}};
 function paint(id,kicker,title,body,opts={}){generation++;screen=id;start.dataset.entry=id;panel.classList.toggle('is-splash',id==='splash');
  const reduced=g.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(id!=='splash')for(const stale of start.querySelectorAll('.entry-curtain,.entry-wipe'))stale.remove();
  const bar=(id==='splash'||opts.bare)?'':`<header class="entry-bar"><span class="entry-brand">${mark(26)}<span class="entry-brand-type"><b>TOUCHLINE</b><em>26</em></span></span><span class="entry-kicker">${kicker}</span>${id==='menu'?'':button('menu','Main menu','class="entry-ghost"')}</header>`;
  panel.innerHTML=id==='splash'?body:`${bar}${opts.head===false?'':`<div class="entry-head"><h1>${title}</h1>${opts.lead?`<p class="entry-lead">${opts.lead}</p>`:''}</div>`}${body}`;
  start.scrollTop=0;
  if(id!=='splash'&&!reduced)panel.animate?.([{opacity:.55,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:200,easing:'ease-out'});
  const heading=panel.querySelector('h1');
  if(id==='splash'){panel.querySelector('.entry-cta')?.focus({preventScroll:true});}
  else if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
 }
 function load(id){const slot=slots.find(x=>x.id===id);if(slot){try{localStorage.setItem('touchline.recent.v2',id);}catch{}enter(slot);}}
 function latest(){let recent;try{recent=slots.find(x=>x.id===localStorage.getItem('touchline.recent.v2'));}catch{}return recent||slots.at(-1);}
 const amount=n=>String(W.money(n)).replace(/^[^\d−-]+/,'');
 /* The console main menu: one composition, our colours, our photographs. */
 function menu(){const recent=latest(),saves=slots.length,hasCareer=!!recent,hasClub=!!recent?.club;
  /* A door that cannot open says why, and never pretends to be a link. */
  const hub=(cmd,title,desc,photo,glyph,lock)=>`<button type="button" class="fd-hub${lock?' is-locked':''}" data-entry="${cmd}"${lock?' disabled aria-disabled="true"':''}><span class="fd-hub-mark" aria-hidden="true">${icon(glyph)}</span><span class="fd-hub-copy"><b>${title}</b><small>${lock?`<em>${lock}</em>`:desc}</small></span><span class="fd-hub-photo" aria-hidden="true">${art(photo)}</span><span class="fd-hub-go" aria-hidden="true">${icon('go')}</span></button>`;
  const tile=(cmd,label,photo,glyph)=>`<button type="button" class="fd-tile" data-entry="${cmd}"><span class="fd-tile-photo" aria-hidden="true">${art(photo)}</span><span class="fd-tile-label"><i aria-hidden="true">${icon(glyph)}</i><span>${label}</span></span></button>`;
  const tabs=[['resume','Continue',saves>0,'No career on this device yet'],['new','New career',true],['archive','Load save',true],['profiles','Manager file',true]];
  const user=recent?`<span class="fd-user-face" aria-hidden="true">${portrait(recent.profile,'head')}</span><span class="fd-user-copy"><b>${esc(recent.profile.name)}</b><small>${esc(recent.club?recent.club.name:'Free agent')} · ${esc(recent.profile.nation)}</small></span>`
   :`<span class="fd-user-face fd-user-face--none" aria-hidden="true">${mark(28)}</span><span class="fd-user-copy"><b>No manager yet</b><small>Manager licence · 2026</small></span>`;
  const seasonYear=(day)=>{try{const T=g.TLTurnover;return T&&T.season?T.season(day):2026;}catch{return 2026;}};
  const season=recent?`Season ${Math.max(1,seasonYear(recent.day)-2025)}`:'Season 2026-27';
  const cont=recent?`<button type="button" class="fd-continue" data-entry="resume" data-id="${esc(recent.id)}"><span class="fd-continue-face" aria-hidden="true">${portrait(recent.profile,'head')}</span><span class="fd-continue-copy"><b>Continue career</b><span class="fd-continue-line"><em>${esc(recent.club?recent.club.name:'Between clubs')}</em><i>${season}</i></span><small>Day ${recent.day} · ${esc(W.date(recent.day))}</small></span></button>`
   :`<button type="button" class="fd-continue fd-continue--empty" data-entry="new"><span class="fd-continue-copy"><b>No career on this device</b><span class="fd-continue-line"><em>Your dugout is waiting</em><i>${season}</i></span><small>Start a new game · ${esc(W.date(1))}</small></span></button>`;
  paint('menu','Career centre','',`
   <header class="fd-bar">
    <span class="fd-logo">${mark(34)}<span class="fd-logo-copy"><b>TOUCHLINE<em>26</em></b><small>Football · life · legacy</small></span></span>
    <nav class="fd-nav" aria-label="Main menu">${tabs.map(([c,l,on,why])=>`<button type="button" class="fd-tab${on?(c==='resume'?' is-on':''):' is-locked'}" data-entry="${c}"${on?'':` disabled aria-disabled="true" title="${why}"`}>${l}</button>`).join('')}</nav>
    <span class="fd-user">${user}</span>
    <button type="button" class="fd-bell" data-entry="archive" aria-label="Career files">${icon('bookmark')}${saves?`<b>${saves}</b>`:''}</button>
   </header>
   <div class="fd-body">
    <div class="fd-lead">
     <h1 class="fd-headline"><span>Your life</span><span>Your football</span><em>your story</em></h1>
     <p class="fd-blurb">Build a life, chase opportunities, manage clubs and leave a legacy, in a world where every fixture is played by the same engine.</p>
    </div>
    <nav class="fd-hubs" aria-label="Where to go">
     ${hub('life','Life','Home, money, family, health.','life','fd-life',hasCareer?'':'Starts with a career')}
     ${hub('careerDesk','Career','Your job, your contract, the board.','career','fd-career',hasCareer?'':'Starts with a career')}
     ${hub('clubDesk','Club','Players, badge, ground and board.','club','fd-club',hasClub?'':(hasCareer?'Sign for a club first':'Starts with a career'))}
     ${hub('archive','Saves','Every career on this device.','trophy','fd-saves')}
    </nav>
   </div>
   <div class="fd-foot">
    <div class="fd-band" aria-hidden="true">${art('roads')}</div>
    ${cont}
    <ul class="fd-tiles">
     <li>${tile('apply','Find a job','job','fd-job')}</li>
     <li>${tile('found','Start a club','pitch','fd-found')}</li>
     <li>${tile('paths','Starting ambition','roads','fd-signpost')}</li>
     <li>${tile('profiles','Manager file','club','fd-manager')}</li>
     <li>${tile('archive','Career files','trophy','fd-files')}</li>
    </ul>
   </div>`,{head:false,bare:true});
 }
 function chosenAmbition(){return AMB.ambition(ambition)||AMB.list[0];}
 function missionMoney(){return Math.round(g.TLFASeason.salary(p.nation,W.careers[p.job]||0)*chosenAmbition().cash*AMB.cashFactor(circ));}
 function journeyRail(i){return `<ol class="entry-steps" aria-label="Career setup">${JOURNEY.map((t,n)=>`<li${n===i?' aria-current="step"':''}><small>0${n+1}</small>${t}</li>`).join('')}</ol>`;}
 // Six beginnings, one world. The card is the choice and the tick is the state.
 // The six beginnings, laid out the way the reference asks: a numbered rail across the top,
 // one row of six cards under a two tone headline, and the promise of a change of path at the foot.
 function ambitions(pick){
  if(pick&&AMB.ambition(pick))ambition=pick;
  const id=chosenAmbition().id;
  const stepName=['Starting ambition','Create manager','Starting circumstances','Confirm and start'];
  const chips=stepName.map((name,n)=>`<li${n===0?' aria-current="step"':''}><span class="entry-step-dot" aria-hidden="true">${n+1}</span><span>${name}</span></li>`).join('<li class="entry-step-join" aria-hidden="true"><i></i></li>');
  paint('ambitions','','',`<div class="entry-ambitions-scene" aria-hidden="true">${art('overlook')}</div>
   <header class="entry-ambition-bar">
    <span class="entry-ambition-brand">${mark(30)}<span><b>TOUCHLINE<em>26</em></b><small>Football · life · legacy</small></span></span>
    <ol class="entry-steps" aria-label="Career setup">${chips}</ol>
    ${button('menu','Back','class="entry-ghost entry-back"')}
   </header>
   <div class="entry-ambition-head">
    <h1 class="entry-ambition-title"><span>Choose your</span><span>Starting <em>ambition</em></span></h1>
    <p class="entry-ambition-lead">How do you want to begin your journey in the Touchline world? Your choice sets your starting point, your challenges and your early opportunities.</p>
   </div>
   <div class="entry-ambitions" role="radiogroup" aria-label="Starting ambition">${AMB.list.map(a=>`<button type="button" class="entry-ambition${a.id===id?' is-chosen':''}" data-entry="pickAmbition" data-id="${esc(a.id)}" role="radio" aria-checked="${a.id===id}"><span class="entry-ambition-photo">${art(a.photo)}<i class="entry-ambition-tick" aria-hidden="true">${icon('check')}</i></span><span class="entry-ambition-body"><b>${esc(a.label)}</b><span>${esc(a.line)}</span>${a.reach?`<em>${esc(a.reach)}</em>`:''}</span></button>`).join('')}</div>
   <div class="entry-ambition-foot">
    <p class="entry-ambition-note">${icon('help')}<span><b>You can still change paths later.</b> Your ambition sets your starting point, not a fixed end. You can move between roles, clubs and even industries as your story grows.<em data-ambition-reach${chosenAmbition().reach?'':' hidden'}>${esc(chosenAmbition().reach||'')}</em></span></p>
    <div class="entry-actions">${button('customStart','Custom start','class="entry-secondary"')}${button('chooseAmbition','Continue','class="entry-next"')}</div>
   </div>`,{bare:true,head:false});
 }
 function markAmbition(id){for(const b of panel.querySelectorAll('[data-entry="pickAmbition"]')){const on=b.dataset.id===id;b.classList.toggle('is-chosen',on);b.setAttribute('aria-checked',String(on));}const reach=panel.querySelector('[data-ambition-reach]'),a=AMB.ambition(id);if(reach&&a){reach.textContent=a.reach||'';reach.hidden=!a.reach;}}
 function optionRow(set,key,title){return `<fieldset class="entry-choice"><legend>${title}</legend><div>${set.map(o=>`<label class="entry-option"><input type="radio" name="${key}" value="${esc(o.id)}"${circ[key]===o.id?' checked':''}><span><b>${esc(o.label)}</b><small>${esc(o.line)}</small></span></label>`).join('')}</div></fieldset>`;}
 function circumstances(){
  paint('circumstances','Career setup / Starting circumstances','What you arrive with',`${journeyRail(2)}<div class="entry-circumstances">${optionRow(AMB.money,'money','The money you arrive with')}${optionRow(AMB.home,'home','Where you live')}</div><div class="entry-ambition-foot"><p class="entry-ambition-note">${icon('money')}<span><b>${esc(chosenAmbition().label)}</b> starts you with <span data-arrival>${W.money(missionMoney())}</span>, and the household bill follows where you live.</span></p><div class="entry-actions">${button('backToAppearance','Back')}${button('toConfirm','Continue','class="entry-next"')}</div></div>`,{lead:'This is what you carry into the career. Money buys you time, and a home decides what the week costs.'});
 }
 function confirmScreen(){
  const a=chosenAmbition();
  paint('confirm','Career setup / Confirm and start','Confirm and start',`${journeyRail(3)}<form class="entry-form" novalidate"><div class="entry-review"><h2>Ready to begin</h2><p>${esc(p.name)||'This manager'} takes the licence today.</p><dl class="entry-facts"><div><dt>Beginning</dt><dd>${esc(a.label)}</dd></div><div><dt>Home</dt><dd>${esc(AMB.homeLabel(circ))}</dd></div><div><dt>Starting money</dt><dd>${W.money(missionMoney())}</dd></div><div><dt>Background</dt><dd>${esc(p.job)}</dd></div><div><dt>Look</dt><dd>${esc(p.face)} face · ${esc(p.skin)} · ${esc(p.hair||'Short crop')}${p.beard&&p.beard!=='None'?` · ${esc(p.beard)}`:''}</dd></div><div><dt>Family</dt><dd>${esc(p.marital)}${p.children.length?` · ${p.children.length} ${p.children.length===1?'child':'children'}`:''}</dd></div></dl><p class="entry-lead">${a.path==='found'?'You start at the district pitch: find players, name the badge, build the ground.':'You start with an interview: a board, a squad and a table to climb.'} The match engine, the calendar and the world outside the ground are the same either way.</p>${a.reach?`<p class="entry-note">${esc(a.reach)}</p>`:''}<p class="entry-note">Every fixture this season is played by the same engine: conditions, roles, benches and all.</p></div><div class="entry-actions">${button('backToCircumstances','Back')}<button type="submit">Begin career</button></div><p role="status" class="entry-status"></p></form>`);
 }
 async function prepare(v,then){path=v;paint('preparing','World office','Opening the world',`<div class="entry-loading">${mark(76)}<p role="status" class="entry-loading-line"></p><progress max="${Object.keys(W.nations).length}" value="0"></progress><small class="entry-loading-note">Every nation builds its own league table before you arrive.</small></div>`);const version=generation,total=Object.keys(W.nations).length;for(const [i,n] of Object.keys(W.nations).entries()){if(generation!==version)return;panel.querySelector('[role=status]').textContent=`Checking the league table in ${n}`;panel.querySelector('.entry-loading-note').textContent=`${i+1} of ${total} football nations ready`;W.table(n,0);panel.querySelector('progress').value=i+1;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));}(then||profiles)();}
 const face=x=>`<span class="entry-person-face" aria-hidden="true">${portrait(x.profile,'head')}</span>`;
 const person=(x,cmd)=>`<div class="entry-person"><button type="button" class="entry-person-main" data-entry="${cmd}" data-id="${esc(x.id)}">${face(x)}<span class="entry-person-copy"><b>${esc(x.profile.name)}</b><small>${esc(x.profile.job)} · ${esc(x.profile.nation)}</small><small>Day ${x.day} · ${esc(W.date(x.day))}</small></span></button>${button('removeFile','Delete',`class="entry-person-del" data-id="${esc(x.id)}" aria-label="Delete ${esc(x.profile.name)} from this device"`)}</div>`;
 function archive(){const last=g.TLCareerFiles.removed(localStorage);
  paint('archive','Local saves','Career files',`${slots.length?`<div class="entry-persons">${slots.map(x=>person(x,'resume')).join('')}</div>`:`<p class="entry-lead">No local career on this device. Start a new game and it will be saved here.</p>`}${last?`<div class="entry-recover"><small>Recovery slot</small>${button('undoFile',`Restore ${esc(last.profile.name)} · day ${last.day}`,`data-id="${esc(last.id)}"`)}</div>`:''}<div class="entry-actions">${button('menu','Back to career centre')}${button('new','Start a new game')}</div>`);
 }
 function profiles(){
  const create=`<button type="button" class="entry-person-main entry-person-new" data-entry="blank"><span class="entry-person-face entry-person-face--new" aria-hidden="true">${mark(40)}</span><span class="entry-person-copy"><b>${slots.length?'Create another manager':'Create a profile'}</b><small>Manager licence · 2026</small><small>Name, nation, look, background</small></span></button>`;
  paint('profiles','Manager file','Choose a manager',slots.length
   ?`<p class="entry-lead">A new career, a new start. Keep the manager you already built, or draw a new one.</p><div class="entry-persons">${create}${slots.map(x=>person(x,'reuse')).join('')}</div><div class="entry-actions">${button('paths','Back to the ambitions')}</div>`
   :`<div class="entry-blank"><div class="entry-blank-copy"><p class="entry-lead">No manager licence on this device yet. Your licence carries your name, home nation, look and background: start new careers with it and it stays with you.</p><button type="button" class="entry-cta" data-entry="blank"><span>Create a profile</span><i aria-hidden="true">${icon('ball')}</i></button><div class="entry-actions">${button('paths','Back to the ambitions')}</div></div><div class="entry-blank-figure" aria-hidden="true">${portrait({...defaults},true)}</div></div>`);
 }
 function studio(){const pay=g.TLFASeason.salary(p.nation,W.careers[p.job]||0);
  return `<aside class="entry-studio">${art('dressing')}<div class="entry-studio-figure" aria-hidden="true">${portrait(p,true)}</div><div class="entry-studio-copy"><small>Manager licence · 2026</small><h2>${esc(p.name)||'Unnamed manager'}</h2><p>${esc(p.nation)} · ${p.age} years · ${esc(p.gender)}</p><dl class="entry-facts"><div><dt>Beginning</dt><dd>${esc(chosenAmbition().label)}</dd></div><div><dt>Background</dt><dd>${esc(p.job)}</dd></div><div><dt>Starting money</dt><dd>${W.money(missionMoney())}</dd></div></dl></div></aside>`;}
 function personal(){return `<div class="entry-fields">
  ${field('name','Manager name',p.name,'required maxlength="48" autocomplete="off"')}
  ${field('age','Age',p.age,'required type="number" min="18" max="90"')}
  ${chips('gender','Gender',['Female','Male'],p)}
  ${chips('marital','Marital status',['Single','Married'],p)}
  <div class="entry-nation"><small>Home nation</small>${button('countries',`${esc(p.nation)}<i>Explore countries</i>`)}</div>
  <div class="entry-span">${visualChoice('job','Your work background',Object.keys(W.careers),p)}</div>
  <fieldset class="entry-family" data-family ${p.marital==='Single'?'hidden':''}><legend>Family</legend><label>Children<input type="number" name="count" value="${p.children.length}" min="0" max="12" required></label><div data-children class="entry-kids"></div></fieldset>
 </div>`;}
 function appearance(){return `<div class="entry-fields entry-fields--look">
  ${visualChoice('face','Face shape',W.faces,p)}
  ${visualChoice('skin','Skin tone',W.skins,p)}
  ${visualChoice('hair','Hairstyle',hairStyles,p)}
  ${visualChoice('beard','Facial hair',beardStyles,p)}
  ${visualChoice('accessory','Accessories',['None','Glasses'],p)}
 </div>`;}
 function editor(){const titles=['Personal details','Build your appearance'];
  paint('editor',`Career setup / Create manager · step ${step+1} of ${steps.length}`,titles[step],`<div class="entry-studio-grid">${studio()}<form class="entry-form" novalidate>${journeyRail(1)}${step===0?personal():appearance()}<div class="entry-actions">${button('previous','Back')}<button type="submit">Next step</button></div><p role="status" class="entry-status"></p></form></div>`);}
 function children(){const host=panel.querySelector('[data-children]');if(!host)return;host.innerHTML=p.children.map((x,i)=>chips('child'+i,'Child '+(i+1),['Girl','Boy'],{['child'+i]:x})).join('');}
 function studioRefresh(){const node=panel.querySelector('.entry-studio');if(node)node.outerHTML=studio();}
 function countries(){const atlas=W.atlas,c=atlas.countries.find(x=>x.name===preview)||atlas.countries[0],zone=atlas.continents.find(x=>x.name===region),F=g.TLFASeason,profile=F.profiles[c.name],artKey={'Europe':'club','Africa':'pitch','North America':'world','Asia':'roads','South America':'life'}[region],wage=F.salary(c.name,100),sibs=atlas.countries.filter(n=>n.continent===region),here=Math.max(0,sibs.findIndex(n=>n.name===c.name)),month=new Date(Date.UTC(2026,profile[0]-1,1)).toLocaleString('en-GB',{month:'long',timeZone:'UTC'}),money=F.salary(c.name,W.careers[p.job]||0),text=profile[5]||'',
 // The nation's story types itself out one word at a time: 118 ms a word, a breath at every full stop.
 words=(()=>{let at=200,q=[];for(const line of String(text).match(/[^.!?]+[.!?]*/g)||[text]){const row=line.trim().split(/\s+/).filter(Boolean);if(!row.length)continue;for(const w of row){q.push([w,at]);at+=118;}at+=430;}return q;})(),
 last=words.length?words[words.length-1][1]+520:0,assoc=atlas.majorAssociations[c.name];
 paint('countries','Manager file / World guide','Choose your home country',`<nav class="nation-zones" aria-label="Continent">${atlas.continents.map(z=>button('region',esc(z.name),`data-zone="${esc(z.name)}" aria-pressed="${region===z.name}"`)).join('')}</nav><div class="nation-layout"><nav class="nation-list" aria-label="Countries in ${esc(region)}">${sibs.map(n=>button('inspect',`${g.TLWorldGuide.flag(n)} <b>${esc(n.code)}</b> ${esc(n.name)}`,`data-nation="${esc(n.name)}" aria-pressed="${n.name===c.name}"`)).join('')}<small class="nation-count">${here+1} of ${sibs.length}</small></nav><article class="nation-dossier"><header class="sq-banner">${art(artKey)}<div><small>${esc(c.continent)} · ${esc(c.code)}</small><h2>${esc(c.name)}</h2><span>Capital · ${esc(c.capital)}</span></div></header><section class="guide-note guide-life"><h3>Life in ${esc(c.name)}</h3><p class="nation-story"><span class="hc-sr">${esc(text)}</span><span aria-hidden="true">${words.map(([w,at])=>`<span class="nation-word" style="--at:${at}ms">${esc(w)}</span>`).join(' ')}</span></p><p class="nation-capital" style="--at:${last}ms"><b>About ${esc(c.capital)}:</b> ${esc(F.identity(c.name,c.capital))}</p></section><div class="nation-facts"><section class="guide-note guide-economy"><h3>Pay and prices</h3><dl class="guide-facts"><div><dt>One regular shift</dt><dd>${W.money(wage)}</dd></div><div><dt>Your starting money (${esc(p.job)})</dt><dd>${W.money(money)}</dd></div></dl></section><section class="guide-note guide-calendar"><h3>Football calendar</h3><dl class="guide-facts"><div><dt>First weekend</dt><dd>${profile[1]} ${month}</dd></div><div><dt>Cup for this continent</dt><dd>${esc(zone.competition)}</dd></div><div><dt>Clubs</dt><dd>${c.members.length}${assoc?' · FA cap 20':''}</dd></div></dl></section></div></article></div><div class="nation-choose"><div><small>Home nation</small><b>${esc(p.nation)} now${preview!==p.nation?` · ${esc(c.name)} chosen`:''}</b></div><div class="nation-choose-acts">${button('cancelCountry','Keep '+esc(p.nation))}${button('confirmCountry','Make '+esc(c.name)+' my home')}</div></div>`);}
 panel.addEventListener('input',e=>{const n=e.target.name,v=e.target.value;if(!n)return;const status=panel.querySelector('.entry-status');if(status)status.textContent='';if(n==='count'){const count=Math.min(12,Math.max(0,Math.floor(+v)||0));p.children=Array.from({length:count},(_,i)=>p.children[i]||'Girl');children();}else if(n.startsWith('child'))p.children[+n.slice(5)]=v;else p[n]=['height','age'].includes(n)?+v:v;
  if(n==='marital'){const fam=panel.querySelector('[data-family]');if(fam)fam.hidden=v==='Single';if(v==='Single'){p.children=[];panel.querySelector('[name=count]').value=0;children();}}
  if(n==='money'||n==='home'){circ[n]=v;const arrival=panel.querySelector('[data-arrival]');if(arrival)arrival.textContent=W.money(missionMoney());return;}
  if(screen==='editor')studioRefresh();});
 panel.addEventListener('submit',e=>{e.preventDefault();const form=e.target,status=form.querySelector('[role=status]');
  if(screen==='confirm'){try{create({...p,path:chosenAmbition().path,ambition:chosenAmbition().id,circumstances:{...circ}});}catch(err){status.textContent=err.message;}return;}
  if(step===0){const name=form.querySelector('[name=name]'),age=form.querySelector('[name=age]'),years=+age.value;
   if(!String(p.name||'').trim()){status.textContent='Give the manager a name.';name.focus();return;}
   if(!(years>=18&&years<=90)){status.textContent='Enter an age between 18 and 90.';age.focus();return;}}
  if(step<steps.length-1){step++;editor();}else circumstances();});
 panel.addEventListener('click',async e=>{const b=e.target.closest('[data-entry]');if(!b||b===start)return;const cmd=b.dataset.entry;if(cmd==='countries'){preview=p.nation;region=W.atlas.countries.find(c=>c.name===preview).continent;countries();return;}if(cmd==='cue'){const host=b.closest('[data-show]');if(host)host.dispatchEvent(new CustomEvent('tl-cue',{detail:b.dataset.cue}));return;}if(cmd==='region'){region=b.dataset.zone;preview=W.atlas.countries.find(c=>c.continent===region).name;countries();return;}if(cmd==='inspect'){preview=b.dataset.nation;countries();panel.querySelector('.nation-screen')?.focus({preventScroll:true});return;}if(cmd==='confirmCountry'||cmd==='cancelCountry'){if(cmd==='confirmCountry')p.nation=preview;editor();return;}if(cmd==='menu'){if(screen==='splash')revealMenu();else menu();return;}if(cmd==='archive')return archive();
if(cmd==='profiles')return profiles();
if(['life','careerDesk','clubDesk'].includes(cmd)){
 const slot=latest();
 if(!slot)return;
 if(cmd==='clubDesk'&&!slot.club)return;
 const page={life:'household',careerDesk:'jobs',clubDesk:'club'}[cmd];
 enter(slot,{view:{page}});
 return;
}if(['removeFile','undoFile'].includes(cmd)){const undo=cmd==='undoFile',id=b.dataset.id,c=undo?g.TLCareerFiles.removed(localStorage):slots.find(x=>x.id===id);if(!c)return;if(await g.TLCareerFiles.confirm(undo?`Return ${c.profile.name}, day ${c.day}, to your local careers?`:`Remove ${c.profile.name}, day ${c.day}, from this device? This replaces the last deleted career in recovery. Cloud saves and other profiles stay untouched.`,undo?'Restore local career':'Delete local career',undo?'Restore career':'Delete career')){try{g.TLCareerFiles[undo?'restore':'remove'](localStorage,id);slots.splice(0,slots.length,...JSON.parse(localStorage.getItem('touchline.careers.v2')));screen==='archive'?archive():(screen==='profiles'?profiles():menu());}catch(err){await g.TLCareerFiles.confirm(err.message,'Career files','Close');}}return;}if(cmd==='resume')return load(b.dataset.id);if(cmd==='new')return ambitions();if(cmd==='paths')return ambitions();if(['found','apply'].includes(cmd))return ambitions(cmd==='found'?'own':'staff');if(cmd==='pickAmbition'){ambition=b.dataset.id;markAmbition(ambition);return;}if(cmd==='chooseAmbition')return prepare(chosenAmbition().path,()=>{p={...defaults};p.children=[];step=0;editor();});
if(cmd==='customStart')return prepare(chosenAmbition().path);if(cmd==='toConfirm')return confirmScreen();if(cmd==='backToCircumstances')return circumstances();if(cmd==='backToAppearance'){step=1;return editor();}if(cmd==='blank'||cmd==='reuse'){p={...defaults,...(cmd==='reuse'?slots.find(x=>x.id===b.dataset.id)?.profile||{}:{})};p.children=[...(p.children||[])];if(!Object.hasOwn(W.nations,p.nation))p.nation=defaults.nation;if(cmd==='reuse'){circ={...AMB.circumstance(p.circumstances)};return circumstances();}step=0;return editor();}if(cmd==='previous'){if(step){step--;editor();}else profiles();}});
 // Hold the tunnel photograph after the ident; Enter can open the curtain early.
 let introTimer;
 function revealMenu(){
   if(screen!=='splash')return;
   clearTimeout(introTimer);
   const settle=()=>{if(screen==='splash')menu();};
   if(g.matchMedia('(prefers-reduced-motion: reduce)').matches||!panel.animate){menu();return;}
   // Fade the ident out before the career centre paints; a timer keeps it honest if frames stall.
   panel.animate([{opacity:1},{opacity:0}],{duration:170,easing:'ease-in'}).finished.then(settle,settle);
   setTimeout(settle,900);
 }
 const letters='TOUCHLINE'.split('').map((c,i)=>`<span aria-hidden="true" style="--order:${i}">${c}</span>`).join('');
 function splash(){
  paint('splash','','',`<div class="door-splash">
   <div class="door-top"><div class="door-brand">${mark(44)}<p class="hud-kicker">Matchday edition · 2026/27<span class="hud-build" title="Build">${(document.querySelector('meta[name="tl-build"]')?.content||'').slice(0,8)}</span></p></div></div>
   <div class="door-ident">
    <h1 class="door-lockup"><span class="hc-sr">Touchline 26</span><span class="door-word" aria-hidden="true">${letters}</span><em class="door-year" aria-hidden="true">26</em></h1>
    <p class="door-tag">From the district pitch to the dugout.</p>
   </div>
   <div class="door-press"><button type="button" class="hud-prompt" data-entry="menu"><span class="hud-key">Enter</span><span class="hud-prompt-label">Press to start</span></button></div>
   <footer class="door-meta"><span>Offline edition</span><span>Season 2026-27</span><span>One world, one match engine</span></footer>
  </div>`);
  introTimer=setTimeout(revealMenu,9500);
 }
 if(skipIdent) menu(); else splash();
}
g.TLCareerEntry={open,portrait};})(window);
