/* One career, two ambitions. This desk never simulates a different world. */
(function(g){'use strict';
const W=g.TLManagerLife,{esc,art,icon}=g.TLClubUI;
const steps=['Personal','Appearance','Review'];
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
function open({panel,slots,enter,create,skipIdent}){let path='found',p={},step=0,screen='',generation=0,preview='',region='',showTimer=0;
 const start=document.getElementById('careerStart');
 const buttons=document.querySelectorAll('[data-fullscreen]');
 function displayState(){for(const b of buttons){b.hidden=!document.fullscreenEnabled;b.textContent=document.fullscreenElement?'Exit full screen':'Full screen';}}
 displayState();document.addEventListener('fullscreenchange',displayState);
 for(const b of buttons)b.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{b.textContent='Use the new tab link ';}};
 function paint(id,kicker,title,body,opts={}){generation++;screen=id;start.dataset.entry=id;panel.classList.toggle('is-splash',id==='splash');
  const reduced=g.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(id!=='splash')for(const stale of start.querySelectorAll('.entry-curtain,.entry-wipe'))stale.remove();
  const bar=id==='splash'?'':`<header class="entry-bar"><span class="entry-brand">${mark(26)}<span class="entry-brand-type"><b>TOUCHLINE</b><em>26</em></span></span><span class="entry-kicker">${kicker}</span>${id==='menu'?'':button('menu','Main menu','class="entry-ghost"')}</header>`;
  panel.innerHTML=id==='splash'?body:`${bar}${opts.head===false?'':`<div class="entry-head"><h1>${title}</h1>${opts.lead?`<p class="entry-lead">${opts.lead}</p>`:''}</div>`}${body}`;
  start.scrollTop=0;
  if(id!=='splash'&&!reduced)panel.animate?.([{opacity:.55,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:200,easing:'ease-out'});
  const heading=panel.querySelector('h1');
  if(id==='splash'){panel.querySelector('.entry-cta')?.focus({preventScroll:true});}
  else if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
 }
 function load(id){const slot=slots.find(x=>x.id===id);if(slot){try{localStorage.setItem('touchline.recent.v2',id);}catch{}enter(slot);}}
 function latest(){let recent;try{recent=slots.find(x=>x.id===localStorage.getItem('touchline.recent.v2'));}catch{}return recent||slots.at(-1);}
 function menu(){const recent=latest(),saves=slots.length;
  const hero=recent?`<section class="entry-hero">${art('floodlights')}<div class="entry-hero-copy"><small>Most recent · day ${recent.day} · ${esc(W.date(recent.day))}</small><h1>${esc(recent.profile.name)}</h1><p>${esc(recent.profile.nation)}${recent.club?` · ${esc(recent.club.name)}`:' · between clubs'}</p><dl class="entry-facts"><div><dt>Background</dt><dd>${esc(recent.profile.job)}</dd></div><div><dt>Squad</dt><dd>${recent.roster?.length||0} players</dd></div><div><dt>Club funds</dt><dd>${W.money(recent.fund||0)}</dd></div></dl><button type="button" class="entry-cta" data-entry="resume" data-id="${esc(recent.id)}"><span>Continue career</span><i aria-hidden="true">${icon('ball')}</i></button></div><div class="entry-hero-figure" aria-hidden="true">${portrait(recent.profile,true)}</div></section>`
   :`<section class="entry-hero entry-hero--new">${art('floodlights')}<div class="entry-hero-copy"><small>No career on this device</small><h1>Your dugout is waiting</h1><p>Found a club from the district pitch, or apply for a job inside the football pyramid. One world, two ambitions, the same match engine.</p><button type="button" class="entry-cta" data-entry="new"><span>Start a new game</span><i aria-hidden="true">${icon('ball')}</i></button></div></section>`;
  const tail=saves?`<div class="entry-doors">
   <button type="button" class="entry-door" data-entry="new">${art('training')}<span class="entry-door-copy"><small>New save</small><b>Start a new game</b><span>Choose a path, build a manager, sign the licence.</span></span></button>
   <button type="button" class="entry-door" data-entry="archive">${art('pressroom')}<span class="entry-door-copy"><small>${saves} local ${saves===1?'career':'careers'}</small><b>Load a career</b><span>${esc(slots.map(x=>x.profile.name).join(' · '))}</span></span></button>
  </div>`:`<ul class="entry-strip">${[['ball','Match engine','Every fixture is simulated, not scripted.'],['team','A living world','Nations, leagues, boards, press and weather.'],['bookmark','Local saves','Careers stay on this device, ready when you are.']].map(([g,b,c])=>`<li>${icon(g)}<b>${b}</b><span>${c}</span></li>`).join('')}</ul>`;
  paint('menu','Career centre','',`${hero}${tail}<footer class="entry-foot"><span>Offline edition</span><span>Season 2026–27</span><span>${recent?'Day '+recent.day+' ready':''}</span></footer>`,{head:false});
 }
 function paths(){paint('paths','Career setup','Your first move',`<div class="entry-paths">${tile('apply','briefing','Path one · the interview','Apply for a job','Win a place in the dugout at a club that already has a badge, a squad and a board.','case')}${tile('found','training','Path two · the founder','Found a club','Start at the district pitch. Find the players, name the badge, build the ground.','shield')}</div>`,{lead:'Two roads, one dugout. The world, the calendar and the match engine are the same whichever road you take.'});}
 async function prepare(v){path=v;paint('preparing','World office','Opening the world',`<div class="entry-loading">${mark(76)}<p role="status" class="entry-loading-line"></p><progress max="${Object.keys(W.nations).length}" value="0"></progress><small class="entry-loading-note">Every nation builds its own league table before you arrive.</small></div>`);const version=generation,total=Object.keys(W.nations).length;for(const [i,n] of Object.keys(W.nations).entries()){if(generation!==version)return;panel.querySelector('[role=status]').textContent=`Checking the league table in ${n}`;panel.querySelector('.entry-loading-note').textContent=`${i+1} of ${total} football nations ready`;W.table(n,0);panel.querySelector('progress').value=i+1;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));}profiles();}
 const face=x=>`<span class="entry-person-face" aria-hidden="true">${portrait(x.profile,'head')}</span>`;
 const person=(x,cmd)=>`<div class="entry-person"><button type="button" class="entry-person-main" data-entry="${cmd}" data-id="${esc(x.id)}">${face(x)}<span class="entry-person-copy"><b>${esc(x.profile.name)}</b><small>${esc(x.profile.job)} · ${esc(x.profile.nation)}</small><small>Day ${x.day} · ${esc(W.date(x.day))}</small></span></button>${button('removeFile','Delete',`class="entry-person-del" data-id="${esc(x.id)}" aria-label="Delete ${esc(x.profile.name)} from this device"`)}</div>`;
 function archive(){const last=g.TLCareerFiles.removed(localStorage);
  paint('archive','Local saves','Career files',`${slots.length?`<div class="entry-persons">${slots.map(x=>person(x,'resume')).join('')}</div>`:`<p class="entry-lead">No local career on this device. Start a new game and it will be saved here.</p>`}${last?`<div class="entry-recover"><small>Recovery slot</small>${button('undoFile',`Restore ${esc(last.profile.name)} · day ${last.day}`,`data-id="${esc(last.id)}"`)}</div>`:''}<div class="entry-actions">${button('menu','Back to career centre')}${button('new','Start a new game')}</div>`);
 }
 function profiles(){
  const create=`<button type="button" class="entry-person-main entry-person-new" data-entry="blank"><span class="entry-person-face entry-person-face--new" aria-hidden="true">${mark(40)}</span><span class="entry-person-copy"><b>${slots.length?'Create another manager':'Create a profile'}</b><small>Manager licence · 2026</small><small>Name, nation, look, background</small></span></button>`;
  paint('profiles','Manager file','Choose a manager',slots.length
   ?`<p class="entry-lead">A new career, a new start. Keep the manager you already built, or draw a new one.</p><div class="entry-persons">${create}${slots.map(x=>person(x,'reuse')).join('')}</div><div class="entry-actions">${button('paths','Back to the two roads')}</div>`
   :`<div class="entry-blank"><div class="entry-blank-copy"><p class="entry-lead">No manager licence on this device yet. Your licence carries your name, home nation, look and background — start new careers with it and it stays with you.</p><button type="button" class="entry-cta" data-entry="blank"><span>Create a profile</span><i aria-hidden="true">${icon('ball')}</i></button><div class="entry-actions">${button('paths','Back to the two roads')}</div></div><div class="entry-blank-figure" aria-hidden="true">${portrait({...defaults},true)}</div></div>`);
 }
 function studio(){const pay=g.TLFASeason.salary(p.nation,W.careers[p.job]||0);
  return `<aside class="entry-studio">${art('dressing')}<div class="entry-studio-figure" aria-hidden="true">${portrait(p,true)}</div><div class="entry-studio-copy"><small>Manager licence · 2026</small><h2>${esc(p.name)||'Unnamed manager'}</h2><p>${esc(p.nation)} · ${p.age} years · ${esc(p.gender)}</p><dl class="entry-facts"><div><dt>Path</dt><dd>${path==='found'?'Found a club':'Apply for a job'}</dd></div><div><dt>Background</dt><dd>${esc(p.job)}</dd></div><div><dt>Starting money</dt><dd>${W.money(pay)}</dd></div></dl></div></aside>`;}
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
 function review(){return `<div class="entry-review"><h2>Ready to sign</h2><p>${esc(p.name)||'This manager'} takes the licence today.</p><dl class="entry-facts"><div><dt>Look</dt><dd>${esc(p.face)} face · ${esc(p.skin)} · ${esc(p.hair||'Short crop')}${p.beard&&p.beard!=='None'?` · ${esc(p.beard)}`:''}</dd></div><div><dt>Accessories</dt><dd>${esc(p.accessory||'None')}</dd></div><div><dt>Family</dt><dd>${esc(p.marital)}${p.children.length?` · ${p.children.length} ${p.children.length===1?'child':'children'}`:''}</dd></div><div><dt>Starting money</dt><dd>${W.money(g.TLFASeason.salary(p.nation,W.careers[p.job]||0))}</dd></div></dl><p class="entry-lead">${path==='found'?'You start at the district pitch: find players, name the badge, build the ground.':'You start with an interview: a board, a squad and a table to climb.'} The match engine, the calendar and the world outside the ground are the same either way.</p><p class="entry-note">Every fixture this season is played by the same engine: conditions, roles, benches and all.</p></div>`;}
 function editor(){const titles=['Personal details','Build your appearance','Review your profile'];
  paint('editor',`Manager file / ${steps[step]}`,titles[step],`<div class="entry-studio-grid">${studio()}<form class="entry-form" novalidate><ol class="entry-rail">${steps.map((x,i)=>`<li${i===step?' aria-current="step"':''}><small>0${i+1}</small>${x}</li>`).join('')}</ol>${step===0?personal():step===1?appearance():review()}<div class="entry-actions">${button('previous','Back')}<button type="submit">${step===2?'Begin career':'Next step'}</button></div><p role="status" class="entry-status"></p></form></div>`);
  children();}
 function children(){const host=panel.querySelector('[data-children]');if(!host)return;host.innerHTML=p.children.map((x,i)=>chips('child'+i,'Child '+(i+1),['Girl','Boy'],{['child'+i]:x})).join('');}
 function studioRefresh(){const node=panel.querySelector('.entry-studio');if(node)node.outerHTML=studio();}
 function countries(){const atlas=W.atlas,c=atlas.countries.find(x=>x.name===preview)||atlas.countries[0],zone=atlas.continents.find(x=>x.name===region),F=g.TLFASeason,profile=F.profiles[c.name],artKey={Europa:'terrace',Afrania:'supporters',Nordica:'floodlights',Pacifica:'quayside',Sudamerica:'training'}[region],wage=F.salary(c.name,100),sibs=atlas.countries.filter(n=>n.continent===region),here=Math.max(0,sibs.findIndex(n=>n.name===c.name)),month=new Date(Date.UTC(2026,profile[0]-1,1)).toLocaleString('en-GB',{month:'long',timeZone:'UTC'}),money=F.salary(c.name,W.careers[p.job]||0),
 cards=[['Life in '+esc(c.name),esc(profile[5])],['About '+esc(c.capital),esc(F.identity(c.name,c.capital))],['Pay and prices',`${wage>100?'Higher':wage<100?'Lower':'Standard'} local pay. One shift here pays ${W.money(wage)}; at the usual rate it is ${W.money(100)}. You arrive with ${W.money(money)}.`],['Football calendar',`${c.members.length} clubs · ${esc(zone.competition)}. First weekend on or after ${profile[1]} ${month}.`]];
 paint('countries','Manager file / World guide','Choose your home country',`<nav class="nation-zones" aria-label="Continent">${atlas.continents.map(z=>button('region',esc(z.name),`data-zone="${esc(z.name)}" aria-pressed="${region===z.name}"`)).join('')}</nav><div class="nation-show" data-show><section class="nation-screen" tabindex="-1" aria-label="${esc(c.name)}">${art(artKey)}<div class="nation-wash" aria-hidden="true"></div><div class="nation-slate"><small class="nation-slate-top">World guide<i></i>${esc(c.continent)}</small><h2>${esc(c.name)}</h2><p>Capital · ${esc(c.capital)} · ${esc(c.code)}</p></div><div class="nation-lower"><div class="nation-cards">${cards.map(([h,t],i)=>`<article class="nation-card${i?'':' is-on'}" data-card="${i}" aria-hidden="${i?'true':'false'}"><small>${h}</small><p>${t}</p></article>`).join('')}</div><div class="nation-cues"><span class="nation-timer" aria-hidden="true"><i></i></span>${cards.map((_,i)=>`<button type="button" data-entry="cue" data-cue="${i}" aria-pressed="${i?'false':'true'}" aria-label="Card ${i+1} of ${cards.length}"><b>0${i+1}</b></button>`).join('')}</div></div></section><nav class="nation-rail" aria-label="Countries in ${esc(region)}">${sibs.map(n=>button('inspect',esc(n.name),`data-nation="${esc(n.name)}" aria-pressed="${n.name===c.name}"`)).join('')}<small>${here+1} of ${sibs.length}</small></nav></div><div class="nation-choose"><div><small>Home nation</small><b>${esc(p.nation)} now${preview!==p.nation?` · ${esc(c.name)} chosen`:''}</b></div><div class="nation-choose-acts">${button('cancelCountry','Keep '+esc(p.nation))}${button('confirmCountry','Make '+esc(c.name)+' my home')}</div></div>`);
 // The cards present themselves; a cue or the arrow keys take over.
 const host=panel.querySelector('[data-show]');
 if(!host)return;
 const faces=[...host.querySelectorAll('.nation-card')],cues=[...host.querySelectorAll('[data-cue]')],bar=host.querySelector('.nation-timer i'),reduced=g.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const show=n=>{const i=(n+faces.length)%faces.length;
  faces.forEach((el,k)=>{el.classList.toggle('is-on',k===i);el.setAttribute('aria-hidden',k===i?'false':'true');});
  cues.forEach((el,k)=>el.setAttribute('aria-pressed',k===i?'true':'false'));
  if(bar&&!reduced){bar.style.animation='none';void bar.offsetWidth;bar.style.animation='';}
  clearTimeout(showTimer);showTimer=0;
  if(!reduced)showTimer=setTimeout(()=>{if(screen==='countries')show(i+1);},5200);};
 host.addEventListener('tl-cue',e=>show(+e.detail));
 host.addEventListener('keydown',e=>{const at=faces.findIndex(f=>f.classList.contains('is-on'));if(e.key==='ArrowRight'){show(at+1);e.preventDefault();}else if(e.key==='ArrowLeft'){show(at-1);e.preventDefault();}});
 show(0);}
 panel.addEventListener('input',e=>{const n=e.target.name,v=e.target.value;if(!n)return;const status=panel.querySelector('.entry-status');if(status)status.textContent='';if(n==='count'){const count=Math.min(12,Math.max(0,Math.floor(+v)||0));p.children=Array.from({length:count},(_,i)=>p.children[i]||'Girl');children();}else if(n.startsWith('child'))p.children[+n.slice(5)]=v;else p[n]=['height','age'].includes(n)?+v:v;
  if(n==='marital'){const fam=panel.querySelector('[data-family]');if(fam)fam.hidden=v==='Single';if(v==='Single'){p.children=[];panel.querySelector('[name=count]').value=0;children();}}
  if(screen==='editor')studioRefresh();});
 panel.addEventListener('submit',e=>{e.preventDefault();const form=e.target,status=form.querySelector('[role=status]');
  if(step===0){const name=form.querySelector('[name=name]'),age=form.querySelector('[name=age]'),years=+age.value;
   if(!String(p.name||'').trim()){status.textContent='Give the manager a name.';name.focus();return;}
   if(!(years>=18&&years<=90)){status.textContent='Enter an age between 18 and 90.';age.focus();return;}}
  if(step<2){step++;editor();}else try{create({...p,path});}catch(err){status.textContent=err.message;}});
 panel.addEventListener('click',async e=>{const b=e.target.closest('[data-entry]');if(!b||b===start)return;const cmd=b.dataset.entry;if(cmd==='countries'){preview=p.nation;region=W.atlas.countries.find(c=>c.name===preview).continent;countries();return;}if(cmd==='cue'){const host=b.closest('[data-show]');if(host)host.dispatchEvent(new CustomEvent('tl-cue',{detail:b.dataset.cue}));return;}if(cmd==='region'){region=b.dataset.zone;preview=W.atlas.countries.find(c=>c.continent===region).name;countries();return;}if(cmd==='inspect'){preview=b.dataset.nation;countries();panel.querySelector('.nation-screen')?.focus({preventScroll:true});return;}if(cmd==='confirmCountry'||cmd==='cancelCountry'){if(cmd==='confirmCountry')p.nation=preview;editor();return;}if(cmd==='menu'){if(screen==='splash')revealMenu();else menu();return;}if(cmd==='archive')return archive();if(['removeFile','undoFile'].includes(cmd)){const undo=cmd==='undoFile',id=b.dataset.id,c=undo?g.TLCareerFiles.removed(localStorage):slots.find(x=>x.id===id);if(!c)return;if(await g.TLCareerFiles.confirm(undo?`Return ${c.profile.name}, day ${c.day}, to your local careers?`:`Remove ${c.profile.name}, day ${c.day}, from this device? This replaces the last deleted career in recovery. Cloud saves and other profiles stay untouched.`,undo?'Restore local career':'Delete local career',undo?'Restore career':'Delete career')){try{g.TLCareerFiles[undo?'restore':'remove'](localStorage,id);slots.splice(0,slots.length,...JSON.parse(localStorage.getItem('touchline.careers.v2')));screen==='archive'?archive():(screen==='profiles'?profiles():menu());}catch(err){await g.TLCareerFiles.confirm(err.message,'Career files','Close');}}return;}if(cmd==='resume')return load(b.dataset.id);if(cmd==='new')return paths();if(cmd==='paths')return paths();if(['found','apply'].includes(cmd))return prepare(cmd);if(cmd==='blank'||cmd==='reuse'){p={...defaults,...(cmd==='reuse'?slots.find(x=>x.id===b.dataset.id)?.profile||{}:{})};p.children=[...(p.children||[])];if(!Object.hasOwn(W.nations,p.nation))p.nation=defaults.nation;step=cmd==='reuse'?2:0;return editor();}if(cmd==='previous'){if(step){step--;editor();}else profiles();}});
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
  paint('splash','','',`<div class="entry-ident">
   <div class="entry-ident-brand">${mark(84)}<p class="entry-kicker">Matchday edition · 2026/27</p></div>
   <h1 class="entry-lockup"><span class="hc-sr">Touchline 26</span><span class="entry-word" aria-hidden="true">${letters}</span><em class="entry-year" aria-hidden="true">26</em></h1>
   <div class="intro-track" aria-hidden="true"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#f4f7df" stroke="#132a26" stroke-width="2"/><path fill="#1d4037" d="m24 15 9 7-4 10H19l-4-10zM8 9l7-5 3 5-6 7zM35 8l6 6-3 7-6-6zM5 27l8 2 3 8-7-1zM36 30l7-3-3 10-7 1zM19 41l7-4 6 6-9 2z"/></svg></div>
   <p class="entry-tagline">From the district pitch to the dugout.</p>
   <div class="entry-cta-row"><button type="button" class="entry-cta" data-entry="menu"><span>Enter Touchline</span><i aria-hidden="true">${icon('ball')}</i></button><small class="entry-hint">or press Enter</small></div>
   <footer class="entry-ident-foot"><span>Offline edition</span><span>Season 2026–27</span><span>One world · one match engine</span></footer>
  </div>`);
  introTimer=setTimeout(revealMenu,9500);
 }
 if(skipIdent) menu(); else splash();
}
g.TLCareerEntry={open,portrait};})(window);
