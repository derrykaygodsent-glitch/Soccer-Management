/* One career, six ambitions. This desk never simulates a different world. */
(function(g){'use strict';
const W=g.TLManagerLife,{esc,art,icon}=g.TLClubUI,AMB=g.TLAmbitions,STANDING=g.TLManagerStanding;
const steps=['Personal','Appearance'];
const JOURNEY=['Starting ambition','Create manager','Starting circumstances','Confirm and start'];
const hairStyles=['Short crop','Buzz cut','Swept','Bun'];
const defaults={name:'',age:28,gender:'Male',expression:'Steady',nation:W.atlas.countries[0].name,job:'Unemployed',marital:'Single',children:[],skin:'Brown',face:'Oval',hair:'Short crop',beard:'None',height:174,build:'Medium',attire:'Track jacket',accessory:'None'};
const beardStyles=['None','Stubble','Moustache','Goatee','Beard'];
const kit={Blazer:'#364361','Training top':'#347c77','Track jacket':'#16494e'};
const marks={Unemployed:'search','Former footballer':'ball','Former international':'star','Corporate official':'case','Community coach':'cone',Single:'star',Married:'heart'};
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
/* Expression is a handful of strokes, not a mood engine: brows and a mouth, four ways. */
const EXPR={
 Steady:{l:'M75 100q13-7 26-3',r:'M145 100q-13-7-26-3',mouth:'M96 155q14-5 28 0-6 13-14 13t-14-13Z',lip:'M104 163q6 3 12 0'},
 Warm:{l:'M75 102q13-7 26-4',r:'M145 102q-13-7-26-4',mouth:'M93 152q17-5 34 1-8 18-17 18t-17-19Z',lip:'M99 161q11 7 22-1'},
 Focused:{l:'M75 95q13-2 26 7',r:'M145 95q-13-2-26 7',mouth:'M97 157q13-2 26 1-6 10-13 10t-13-11Z',lip:'M104 164q6 2 12 0'},
 Dry:{l:'M75 95q13-10 26-1',r:'M145 104q-13-4-26 0',mouth:'M96 157q14-4 28 2-6 11-14 11t-14-13Z',lip:'M106 165q6 4 12-2'}};
function expressionOf(p){
 const v=String(p&&p.expression||'').toLowerCase();
 return v==='warm'?'Warm':v==='focused'||v==='stern'?'Focused':v==='dry'||v==='wry'?'Dry':'Steady';
}
/* Age is not a number on a card: it is the grey at the temple, the two lines by the eye and the
   fold from the nose. Everything scales off one 0-1 value so a 34-year-old is not a 60-year-old. */
function ageLook(p){
 const age=Math.max(18,Math.min(70,Number(p&&p.age)||30));
 const grey=age<32?0:Math.min(1,(age-32)/26);
 const lines=age<30?0:age<40?1:age<50?2:3;
 return {age,grey,lines,temple:grey>0.15};
}
const greyMix=(hex,g,target)=>{const a=hex.replace('#','').match(/../g).map(x=>parseInt(x,16));
 return '#'+a.map((v,i)=>Math.round(v+(target[i]-v)*Math.min(1,g)).toString(16).padStart(2,'0')).join('');};
function portrait(p,bust,opts){
 const o=opts||{},cl=o.club||null,u=++portraitTag,k=SKIN[p.skin]||SKIN.Brown,jk=JACKET[p.attire]||JACKET['Track jacket'],style=p.hair||'Short crop',face=HEAD[p.face]||HEAD.Oval,h=`url(#hair${u})`;
 /* the collar is the club: the same two colours as the badge, so the manager is in the shirt */
 const shirt=cl&&cl.shirt?cl.shirt:'#dbe3d6',trim=cl&&(cl.collar||cl.trim||cl.secondary)?(cl.collar||cl.trim||cl.secondary):'#c9d2c6',pin=cl&&cl.trim?cl.trim:'#d7f889';
 const look=ageLook(p),ex=EXPR[expressionOf(p)];
 const hairA=greyMix('#4d3c2d',look.grey*0.85,[126,120,112]),hairB=greyMix('#2c241e',look.grey,[92,88,82]),hairC=greyMix('#191411',look.grey*0.7,[58,55,52]);
 const fh=facial(p.beard,h,k);
 const view=bust==='head'?'52 34 116 152':bust?'34 24 152 218':'0 0 220 300';
 const wide=p.build==='Broad'?8:p.build==='Lean'?-7:0;
 return `<svg viewBox="${view}" role="img" aria-label="Manager illustration">
 <defs>
  <linearGradient id="jk${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${jk.a}"/><stop offset="1" stop-color="${jk.b}"/></linearGradient>
  <linearGradient id="lap${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${jk.lapel}"/><stop offset="1" stop-color="${jk.b}"/></linearGradient>
  <linearGradient id="hair${u}" x1=".15" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="${hairA}"/><stop offset=".4" stop-color="${hairB}"/><stop offset="1" stop-color="${hairC}"/></linearGradient>
  <linearGradient id="neck${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${k.shade}"/><stop offset=".55" stop-color="${k.shade}"/><stop offset="1" stop-color="${k.deep}"/></linearGradient>
  <radialGradient id="face${u}" cx=".35" cy=".28" r=".85"><stop offset="0" stop-color="${k.light}"/><stop offset=".52" stop-color="${k.base}"/><stop offset="1" stop-color="${k.shade}"/></radialGradient>
 </defs>
 <path fill="url(#jk${u})" d="M4 300c2-44 26-68 64-78l20-4h${44+wide*2}l20 4c38 10 62 34 64 78Z"/>
 <path d="M90 138c-1 34 1 62 5 78 2 8 6 12 15 12s13-4 15-12c4-16 6-44 5-78Z" fill="url(#neck${u})"/>
 <path d="M110 178c9 0 17-6 25-16-6 13-15 21-25 21s-19-8-25-21c8 10 16 16 25 16Z" fill="${k.deep}" opacity=".42"/>
 <path d="M95 152c0 18 1 32 3 44M125 152c0 18-1 32-3 44" stroke="${k.deep}" stroke-width="2.4" opacity=".12" fill="none" stroke-linecap="round"/>
 <path fill="${shirt}" d="M92 200c6 9 12 12 18 12s12-3 18-12l10 24-28 38-28-38Z"/>
 <path fill="${trim}" d="M92 200l-11 9 14 11 6-20Zm36 0l11 9-14 11-6-20Z"/>
 <path fill="url(#lap${u})" d="M92 200 72 190l-14 32 32 58 2-80Zm36 0 20-10 14 32-32 58-2-80Z"/>
 <path d="M92 200l-14 10 16 8Zm36 0l14 10-16 8Z" fill="#ffffff18"/>
 <g transform="translate(147 236)"><rect width="14" height="14" rx="4" fill="${pin}"/><path d="M3.4 4.6h7.6l-.8 1.7H2.6Zm3 2.3h2.1l-1.9 3.6H4.4Zm2.6 1.7h2l-1 2h-2Z" fill="#101a08"/></g>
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
 <path d="${ex.l}" stroke="${k.brow}" stroke-width="4.2" fill="none" stroke-linecap="round"/>
 <path d="${ex.r}" stroke="${k.brow}" stroke-width="4.2" fill="none" stroke-linecap="round"/>
 <path d="M77 112q11-7 22 0-11 8-22 0Z" fill="#f8f2ea"/>
 <path d="M143 112q-11-7-22 0 11 8 22 0Z" fill="#f8f2ea"/>
 <circle cx="88" cy="112" r="5.1" fill="#4a3125"/><circle cx="88" cy="112" r="2.5" fill="#150e0a"/><circle cx="89.6" cy="110.4" r="1.3" fill="#fff" opacity=".9"/>
 <circle cx="132" cy="112" r="5.1" fill="#4a3125"/><circle cx="132" cy="112" r="2.5" fill="#150e0a"/><circle cx="133.6" cy="110.4" r="1.3" fill="#fff" opacity=".9"/>
 <path d="M77 112q11-7 22 0" stroke="#2b1e18" stroke-width="2.4" fill="none" stroke-linecap="round"/>
 <path d="M143 112q-11-7-22 0" stroke="#2b1e18" stroke-width="2.4" fill="none" stroke-linecap="round"/>
 <path d="M76 105q11-5 22-1" stroke="${k.shade}" stroke-width="1.8" fill="none" opacity=".4"/>
 <path d="M144 105q-11-5-22-1" stroke="${k.shade}" stroke-width="1.8" fill="none" opacity=".4"/>
 <path d="${ex.mouth}" fill="${k.lip}"/>
 <path d="M96 155q14 4 28 0" stroke="${k.deep}" stroke-width="1.5" fill="none" opacity=".5"/>
 <path d="${ex.lip}" stroke="${k.light}" stroke-width="2" fill="none" opacity=".45" stroke-linecap="round"/>
 <path d="M100 180q10 4 20 0" stroke="${k.shade}" stroke-width="1.8" fill="none" opacity=".22"/>
 ${fh.top}
 ${(HAIR[style]||HAIR['Short crop'])(h)}
 <path d="M62 96c14 8 30 11 48 9 5 0 9-1 13-2-16 6-34 8-50 3-5-2-9-5-11-10Z" fill="#000" opacity=".14"/>
 ${p.accessory==='Glasses'?'<g fill="#eaf4ff" fill-opacity=".12" stroke="#1d2733" stroke-width="2.4"><rect x="72" y="102" width="30" height="22" rx="8"/><rect x="118" y="102" width="30" height="22" rx="8"/><path d="M102 111h16M72 108l-9-4M148 108l9-4" fill="none"/></g>':''}
 ${look.lines>=1?`<path d="M69 118q3 6 1 12M151 118q-3 6-1 12" stroke="${k.deep}" stroke-width="1.5" fill="none" opacity=".35" stroke-linecap="round"/>`:''}
 ${look.lines>=2?`<path d="M84 92q10-4 20 0M116 92q10-4 20 0" stroke="${k.shade}" stroke-width="1.6" fill="none" opacity=".3" stroke-linecap="round"/><path d="M98 136q6-6 12-8M122 136q-6-6-12-8" stroke="${k.deep}" stroke-width="1.6" fill="none" opacity=".26" stroke-linecap="round"/>`:''}
 ${look.lines>=3?`<path d="M88 84q12-3 24 0M108 84q12-3 24 0M72 130q4-4 2-9M148 130q-4-4-2-9" stroke="${k.shade}" stroke-width="1.5" fill="none" opacity=".24" stroke-linecap="round"/>`:''}
 ${look.temple?`<path d="M63 78c-2 12-1 22 2 30M157 78c2 12 1 22-2 30" stroke="#cfcac2" stroke-width="3.4" fill="none" opacity="${(0.22+look.grey*0.5).toFixed(2)}" stroke-linecap="round"/>`:''}
 <path d="M62 104c1-32 21-52 47-52" stroke="#f2ffe9" stroke-width="2.4" opacity=".2" fill="none" stroke-linecap="round"/>
 <path d="M38 270c9-24 25-38 45-45" stroke="#f2ffe9" stroke-width="2" opacity=".14" fill="none"/>
 </svg>`;}
/* Picture tiles: the art carries the choice, the words carry the meaning. */
const tile=(cmd,image,eyebrow,title,line,glyph)=>`<button type="button" class="entry-path" data-entry="${cmd}">${art(image)}<span class="entry-path-copy"><small>${eyebrow}</small><b>${title}</b><span>${line}</span></span><i class="entry-path-mark" aria-hidden="true">${icon(glyph)}</i></button>`;
function visualChoice(key,title,values,p){const swatches=['#f0c4a3','#c18b66','#98603f','#623d30'];
 return `<fieldset class="look-picker"><legend>${title}</legend><div style="--n:${values.length}">${values.map((v,i)=>`<label><input type="radio" name="${key}" value="${esc(v)}" ${p[key]===v?'checked':''}><span class="look-tile">${key==='skin'?`<i class="skin-sample" style="background:${swatches[i]}"></i>`:['face','hair','beard','accessory'].includes(key)?portrait({...p,[key]:v},'head'):icon(marks[v]||'team')}<b>${esc(v)}</b><i class="look-tick">✓</i></span></label>`).join('')}</div></fieldset>`;}
/* Text chips for short lists: no native dropdowns in the studio. */
function chips(key,title,values,p){return `<fieldset class="look-picker look-chips"><legend>${title}</legend><div>${values.map(v=>`<label><input type="radio" name="${key}" value="${esc(v)}" ${p[key]===v?'checked':''}><span class="look-tile"><b>${esc(v)}</b><i class="look-tick">✓</i></span></label>`).join('')}</div></fieldset>`;}
function open({panel,slots,enter,create}){let ambition='own',club='',league='',circ={money:'steady',home:'rented',situation:'modest',difficulty:'balanced'},path='found',p={},step=0,screen='',generation=0,preview='',region='',showTimer=0;
 const start=document.getElementById('careerStart');
 const buttons=document.querySelectorAll('[data-fullscreen]');
 function displayState(){for(const b of buttons){b.hidden=!document.fullscreenEnabled;b.textContent=document.fullscreenElement?'Exit full screen':'Full screen';}}
 displayState();document.addEventListener('fullscreenchange',displayState);
 for(const b of buttons)b.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{b.textContent='Use the new tab link ';}};
 function paint(id,kicker,title,body,opts={}){generation++;revealing=false;screen=id;start.dataset.entry=id;panel.classList.toggle('is-splash',id==='splash');if(id!=='splash')disarmSplash();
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
 /* The career centre: the four ways into a career sit in the cards, the career's own
    sections sit in the bar. Nothing is offered twice. */
 function menu(){const recent=latest(),saves=slots.length,hasCareer=!!recent,hasClub=!!recent?.club;
  /* A door that cannot open says why, and never pretends to be a link. */
  const link=(cmd,label,on,why)=>`<button type="button" class="fd-tab${on?'':' is-locked'}" data-entry="${cmd}"${on?'':` disabled aria-disabled="true" title="${esc(why)}"`}>${label}</button>`;
  const card=(cmd,title,desc,photo,glyph,id,now)=>`<button type="button" class="fd-hub${now?' fd-hub--now':''}" data-entry="${cmd}"${id?` data-id="${esc(id)}"`:''}><span class="fd-hub-mark" aria-hidden="true">${icon(glyph)}</span><span class="fd-hub-copy"><b>${title}</b><small>${desc}</small></span><span class="fd-hub-photo" aria-hidden="true">${photo}</span><span class="fd-hub-go" aria-hidden="true">${icon('go')}</span></button>`;
  const user=recent?`<span class="fd-user-face" aria-hidden="true">${portrait(recent.profile,'head')}</span><span class="fd-user-copy"><b>${esc(recent.profile.name)}</b><small>${esc(recent.club?recent.club.name:'Free agent')} · ${esc(recent.profile.nation)}</small></span>`
   :`<span class="fd-user-face fd-user-face--none" aria-hidden="true">${mark(28)}</span><span class="fd-user-copy"><b>No manager yet</b><small>Manager licence · 2026</small></span>`;
  const seasonYear=(day)=>{try{const T=g.TLTurnover;return T&&T.season?T.season(day):2026;}catch{return 2026;}};
  const season=recent?`Season ${Math.max(1,seasonYear(recent.day)-2025)}`:'Season 2026-27';
  const resume=recent
   ?card('resume','Continue',`${esc(recent.club?recent.club.name:'Between clubs')}<br>${esc(season)} · Day ${recent.day}`,art('pitch'),'fd-career',recent.id,true)
   :card('new','Continue','No career on this device.<br>Your dugout is waiting.',art('pitch'),'fd-career','',true);
  paint('menu','Career centre','',`
   <header class="fd-bar">
    <span class="fd-logo">${mark(34)}<span class="fd-logo-copy"><b>TOUCHLINE<em>26</em></b><small>Football · life · legacy</small></span></span>
    <nav class="fd-nav" aria-label="Your career">${link('life','Life',hasCareer,'Starts with a career')}${link('careerDesk','Career',hasCareer,'Starts with a career')}${link('clubDesk','Club',hasClub,hasCareer?'Sign for a club first':'Starts with a career')}${link('archive','Saves',true,'')}</nav>
    <span class="fd-user">${user}</span>
   </header>
   <div class="fd-body">
    <div class="fd-lead">
     <h1 class="fd-headline"><span>Your life</span><span>Your football</span><em>your story</em></h1>
     <p class="fd-blurb">Build a life, chase opportunities, manage clubs and leave a legacy, in a world where every fixture is played by the same engine.</p>
    </div>
    <nav class="fd-hubs" aria-label="Where to start">
     ${resume}
     ${card('new','New career','Six beginnings, one world.',art('roads'),'fd-signpost')}
     ${card('archive','Load save',saves?`${saves} career${saves===1?'':'s'} on this device.`:'Nothing saved on this device yet.',art('trophy'),'fd-files')}
     ${card('profiles','Manager file','Portrait, licence and record.',art('club'),'fd-manager')}
    </nav>
   </div>`,{head:false,bare:true});
 }
 function chosenAmbition(){return AMB.ambition(ambition)||AMB.list[0];}
 function missionMoney(){return Math.round(g.TLFASeason.salary(p.nation,W.careers[p.job]||0)*chosenAmbition().cash*AMB.cashFactor(circ)*AMB.difficultyFactor(circ));}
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
    <p class="entry-ambition-lead">Three ways into the same world. Take over a club that is already playing, or start one of your own. The third door is not open yet: a staff career is being built, and it will not pretend otherwise.</p>
   </div>
   <div class="entry-ambitions" role="radiogroup" aria-label="Starting ambition">${AMB.list.map(a=>`<button type="button" class="entry-ambition${a.id===id?' is-chosen':''}${a.locked?' is-locked':''}" data-entry="pickAmbition" data-id="${esc(a.id)}" role="radio" aria-checked="${a.id===id}"${a.locked?' aria-disabled="true"':''}><span class="entry-ambition-photo">${art(a.photo)}<i class="entry-ambition-tick" aria-hidden="true">${icon('check')}</i>${a.locked?`<i class="entry-ambition-later" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="4.6" y="10.2" width="14.8" height="9.6" rx="2.2"/><path d="M8.2 10.2V7.6a3.8 3.8 0 0 1 7.6 0v2.6"/></svg>Not yet</i>`:''}</span><span class="entry-ambition-body"><b>${esc(a.label)}</b><span>${esc(a.line)}</span>${a.note?`<em>${esc(a.note)}</em>`:''}</span></button>`).join('')}</div>
   <div class="entry-ambition-foot">
    <p class="entry-ambition-note">${icon('help')}<span><b>Your ambition sets where you start, not where you end.</b> No club on these cards is graded for you. Strength, budget and patience are things you find out from the inside.</span></p>
    <div class="entry-actions">${button('customStart','Custom start','class="entry-secondary"')}${button('chooseAmbition','Continue','class="entry-next"')}</div>
   </div>`,{bare:true,head:false});
 }
 /* The club door. Every club in every league, and not one of them graded: the board's
    patience, the squad and the table the appointment lands in are the only signals. */
 function leagueNow(){return W.atlas.countries.find(c=>c.name===league)||W.atlas.countries.find(c=>c.name===p.nation)||W.atlas.countries[0];}
 function crestTag(name){try{return g.TLClubCrest.svg(name);}catch{return '';}}
 function clubCards(country){
  const city=id=>country.places?.find(t=>t.id===id)?.name||country.name;
  return country.members.map(m=>`<button type="button" class="entry-club${m.name===club?' is-chosen':''}" data-entry="pickClub" data-club="${esc(m.name)}" role="radio" aria-checked="${m.name===club}"><span class="entry-club-crest" aria-hidden="true">${crestTag(m.name)}</span><span class="entry-club-copy"><b>${esc(m.name)}</b><small>${esc(city(m.home))}</small></span></button>`).join('');
 }
 function clubPanel(country){
  return `<p class="entry-club-head"><b>${esc(country.league)}</b><small>${country.members.length} clubs · ${esc(country.name)}</small></p><div class="entry-clubs" role="radiogroup" aria-label="Clubs in ${esc(country.league)}">${clubCards(country)}</div><p class="entry-club-foot">No ratings, no budgets, no forecast. Whatever the badge promises, the table will be the one to tell you.</p>`;
 }
 function clubPick(){
  const country=leagueNow();
  const stepName=['Starting ambition','Create manager','Starting circumstances','Confirm and start'];
  const chips=stepName.map((name,n)=>`<li${n===0?' aria-current="step"':''}><span class="entry-step-dot" aria-hidden="true">${n+1}</span><span>${name}</span></li>`).join('<li class="entry-step-join" aria-hidden="true"><i></i></li>');
  paint('clubs','Career setup / Choose a club','Choose the club you will take over',`<div class="entry-ambitions-scene entry-club-scene" aria-hidden="true">${art('club')}</div>
   <header class="entry-ambition-bar">
    <span class="entry-ambition-brand">${mark(30)}<span><b>TOUCHLINE<em>26</em></b><small>Football · life · legacy</small></span></span>
    <ol class="entry-steps" aria-label="Career setup">${chips}</ol>
    ${button('menu','Back','class="entry-ghost entry-back"')}
   </header>
   <div class="entry-ambition-head entry-club-tagline">
    <h1 class="entry-ambition-title"><span>Take over</span><span>any <em>club</em></span></h1>
    <p class="entry-ambition-lead">Every club in every league is on this list, and none of them is graded for you: no stars, no budget, no forecast. Pick a badge in December and find out what you have inherited, because the board has just sacked its manager and hired a name nobody knows.</p>
   </div>
   <div class="entry-club-body">
    <nav class="entry-club-leagues" aria-label="Leagues">${W.atlas.countries.map(c=>`<button type="button" data-entry="pickLeague" data-nation="${esc(c.name)}" aria-pressed="${c.name===country.name}"><span class="entry-club-flag">${g.TLWorldGuide.flag(c)}</span><span><b>${esc(c.name)}</b><small>${esc(c.league)}</small></span></button>`).join('')}</nav>
    <div class="entry-club-panel" data-club-panel>${clubPanel(country)}</div>
   </div>
   <div class="entry-ambition-foot">
    <p class="entry-ambition-note">${icon('help')}<span><b data-club-note>${club?'You will take over '+esc(club)+'.':'No club chosen yet.'}</b> You arrive mid-season, the board's appointment out of nowhere, and the table you inherit is the world's own.</span></p>
    <div class="entry-actions">${button('ambitions','Back','class="entry-secondary"')}${button('takeClub','Continue','class="entry-next"'+ (club?'':' disabled'))}</div>
   </div>`,{bare:true,head:false});
 }
 function clubPaint(){
  const country=leagueNow();
  for(const b of panel.querySelectorAll('[data-entry="pickLeague"]'))b.setAttribute('aria-pressed',String(b.dataset.nation===country.name));
  const host=panel.querySelector('[data-club-panel]');
  if(host)host.innerHTML=clubPanel(country);
  const note=panel.querySelector('[data-club-note]');
  if(note)note.textContent=club?'You will take over '+club+'.':'No club chosen yet.';
  const next=panel.querySelector('[data-entry="takeClub"]');
  if(next)next.disabled=!club;
 }
 function markAmbition(id){for(const b of panel.querySelectorAll('[data-entry="pickAmbition"]')){const on=b.dataset.id===id;b.classList.toggle('is-chosen',on);b.setAttribute('aria-checked',String(on));}}
 function optionRow(set,key,title){return `<fieldset class="entry-choice"><legend>${title}</legend><div>${set.map(o=>`<label class="entry-option"><input type="radio" name="${key}" value="${esc(o.id)}"${circ[key]===o.id?' checked':''}><span><b>${esc(o.label)}</b><small>${esc(o.line)}</small></span></label>`).join('')}</div></fieldset>`;}
/* ---- Starting circumstances, drawn to the reference sheet ---------------- */
const CSI={
 home:'<path d="M4 11.2 12 4.6l8 6.6"/><path d="M6 10.4V20h12v-9.6"/><path d="M10.2 20v-4.6h3.6V20"/>',
 cash:'<rect x="3.2" y="6.4" width="17.6" height="11.2" rx="1.8"/><circle cx="12" cy="12" r="2.6"/><path d="M6.4 9.4h.01M17.6 14.6h.01"/>',
 family:'<circle cx="9" cy="9.6" r="3"/><path d="M3.4 19.4c.6-3.2 2.9-5 5.6-5s5 1.8 5.6 5"/><circle cx="17" cy="11" r="2.2"/><path d="M15 18.8c.4-1.9 1.7-3 3.4-3 1.2 0 2.2.6 2.8 1.7"/>',
 shop:'<path d="M4 9.4h16l-1.4 3.2H5.4L4 9.4Z"/><path d="M5.2 12.6V20h13.6v-7.4"/><path d="M9.6 20v-4.2h4.8V20"/><path d="M4.6 9.4 6.6 4.6h10.8l2 4.8"/>',
 star:'<path d="m12 4.4 2.4 4.8 5.3.8-3.8 3.7.9 5.3-4.8-2.5-4.8 2.5.9-5.3-3.8-3.7 5.3-.8L12 4.4Z"/>',
 alert:'<path d="M12 4.4 21 19.6H3L12 4.4Z"/><path d="M12 10v4.2"/><path d="M12 17.2h.01"/>',
 whistle:'<path d="M13.6 7.8h6.2a1.4 1.4 0 0 1 1.4 1.4v2.2a6.4 6.4 0 1 1-6.4-6.4V8a1.4 1.4 0 0 1 1.4-1.4"/><circle cx="10.6" cy="14.4" r="2.6"/>',
 pulse:'<path d="M3.4 12.4h3.6L9 8.2l3 8 2.2-3.8h6.2"/>',
 case:'<rect x="3.2" y="7.6" width="17.6" height="11.6" rx="2"/><path d="M9 7.6V6a1.4 1.4 0 0 1 1.4-1.4h3.2A1.4 1.4 0 0 1 15 6v1.6"/><path d="M3.2 12.6h17.6"/>',
 shield:'<path d="M12 3.6 18.8 6v6.1c0 3.9-2.7 6.9-6.8 8.3-4.1-1.4-6.8-4.4-6.8-8.3V6L12 3.6Z"/>'};
function csIcon(name,size){size=size||20;return `<svg class="cv2-ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${CSI[name]||''}</svg>`;}
const CS_ART={modest:'roads',comfortable:'club',family:'life',business:'career',expectations:'trophy',tough:'ground'};
function csDependants(){const kids=p.children.length,partner=p.marital==='Married';
 if(kids&&partner)return `${kids} ${kids===1?'child':'children'}, 1 partner`;
 if(kids)return `${kids} ${kids===1?'child':'children'}`;
 return partner?'1 partner':'None';}
function csFacts(){
 return `<div>${csIcon('cash',19)}<span>Starting Money</span><b data-cs-money>${W.money(missionMoney())}</b></div>
 <div>${csIcon('home',19)}<span>Housing</span><b data-cs-home>${esc(AMB.homeLabel(circ))}</b></div>
 <div>${csIcon('case',19)}<span>Current Job</span><b>${esc(p.job)}</b></div>
 <div>${csIcon('family',19)}<span>Dependants</span><b>${esc(csDependants())}</b></div>
 <div>${csIcon('pulse',19)}<span>Relationship Status</span><b>${esc(p.marital)}</b></div>
 <div>${csIcon('whistle',19)}<span>Health</span><b>Fit</b></div>`;
}
function csRows(){
 return AMB.situations.map(s=>{const on=circ.situation===s.id;
  return `<button type="button" class="cs2-opt${on?' is-on':''}" data-entry="csPick" data-id="${s.id}" aria-pressed="${on}">
   <i class="cs2-opt-icon" aria-hidden="true">${csIcon(s.icon,22)}</i>
   <span class="cs2-opt-copy"><b>${esc(s.label)}</b><small>${esc(s.line)}</small></span>
   <span class="cs2-opt-photo" aria-hidden="true">${art(CS_ART[s.id]||'roads')}</span>
   <i class="cs2-radio" aria-hidden="true"></i>
  </button>`;}).join('');
}
function csDifficulty(){
 return `<h2 class="cs2-panel-head">${csIcon('chart',20)}Difficulty <i class="cs2-info" aria-hidden="true">${cvIcon('info',14)}</i></h2>
 <div class="cs2-diffs">${AMB.difficulty.map(d=>{const on=circ.difficulty===d.id;
  return `<button type="button" class="cs2-diff${on?' is-on':''}" data-entry="csDiff" data-id="${d.id}" aria-pressed="${on}"><b>${esc(d.label)}</b><small>${esc(d.line)}</small></button>`;}).join('')}</div>`;
}
function csWorld(){
 const places=cvPlaces(p.nation),zone=W.atlas.countries.find(c=>c.name===p.nation)||W.atlas.countries[0];
 const pic='world';
 const sel=(name,label,value)=>`<div class="cs2-wrow"><span class="cs2-wlabel">${label}</span><span class="cs2-wctl"><select class="cv2-input" name="${name}" aria-label="${label}">${places.map(v=>`<option${value===v?' selected':''}>${esc(v)}</option>`).join('')}</select></span></div>`;
 return `<h2 class="cs2-panel-head">${csIcon('home',20)}World &amp; Location</h2>
 <div class="cs2-wphoto" aria-hidden="true">${art(pic)}</div>
 <div class="cs2-wrows">
  <div class="cs2-wrow"><span class="cs2-wlabel">Starting Country</span><span class="cs2-wctl cv2-flagsel">${g.TLWorldGuide.flag(zone)}<select class="cv2-input" name="csNation" aria-label="Starting country">${W.atlas.countries.map(c=>`<option value="${esc(c.name)}"${c.name===p.nation?' selected':''}>${esc(c.name)}</option>`).join('')}</select></span></div>
  ${sel('csCity','Starting City',p.startCity)}
  <div class="cs2-wrow"><span class="cs2-wlabel">Home District <i class="cs2-info" aria-hidden="true">${cvIcon('info',14)}</i></span><span class="cs2-wctl"><select class="cv2-input" name="csDistrict" aria-label="Home district">${places.map(v=>`<option${p.district===v?' selected':''}>${esc(v)}</option>`).join('')}</select></span></div>
 </div>`;
}
function csManagerCard(){
 const c=W.atlas.countries.find(x=>x.name===p.nation)||W.atlas.countries[0];
 return `<article class="cs2-manager">
  <div class="cs2-mtop"><span class="cs2-mcopy"><b data-cs-name>${esc(p.name)||'Unnamed manager'}</b><small>${g.TLWorldGuide.flag(c)} ${esc(c.name)} <i>|</i> Age ${p.age}</small></span><i class="cs2-mshield" aria-hidden="true">${cvIcon('shield',58)}<em>TL26</em></i></div>
  <div class="cs2-mbegin"><i class="cs2-mico" aria-hidden="true">${csIcon('whistle',22)}</i><span><small>Starting Ambition</small><b>${esc(chosenAmbition().label)}</b></span><button type="button" class="cs2-edit" data-entry="editManager" aria-label="Change the manager">${cvIcon('pencil',17)}</button></div>
 </article>`;
}
function csFoot(){
 return `<footer class="cv2-foot cs2-foot"><i class="cv2-footico" aria-hidden="true">${cvIcon('info',22)}</i><p>You can still change parts of your circumstances later through your choices, progress and life events.</p><button type="submit" class="cv2-go cs2-go">Continue ${cvIcon('arrow',20)}</button></footer>`;
}
function circumstances(){
 cvSeed();
 if(!circ.situation)circ.situation=AMB.situationFor(circ).id;
 if(!circ.difficulty)circ.difficulty='balanced';
 p.startCity=p.startCity||p.place||cvPlaces(p.nation)[0];
 p.district=p.district||cvPlaces(p.nation)[1]||p.startCity;
 paint('circumstances','','',`<div class="cv2 cs2">
  <div class="cv2-photo" aria-hidden="true">${art('overlook')}</div>
  <div class="cv2-shade" aria-hidden="true"></div>
  <form class="entry-form cv2-form cs2-form" novalidate>
   ${cvBar(2)}
   <div class="cs2-body">
    <section class="cs2-left">${csManagerCard()}</section>
    <section class="cs2-mid">
     <div class="cs2-head">
      <h1><span>Set your</span><span>Starting <em>Circumstances</em></span></h1>
      <i class="cv2-rule" aria-hidden="true"></i>
      <p>Choose the life situation you want to start with. This shapes your resources, responsibilities and early opportunities in the Touchline world.</p>
     </div>
     <div class="cs2-list" aria-label="Starting situation">${csRows()}</div>
    </section>
    <aside class="cs2-right">
     <section class="cs2-panel cs2-sit"><h2 class="cs2-panel-head">Your Starting Situation</h2><div class="cs2-sitphoto" aria-hidden="true">${art('household')}</div><div class="cs2-facts" data-cs-facts>${csFacts()}</div></section>
     <section class="cs2-panel">${csDifficulty()}</section>
     <section class="cs2-panel cs2-world">${csWorld()}</section>
    </aside>
   </div>
   ${csFoot()}
   <p role="status" class="entry-status"></p>
  </form>
 </div>`,{bare:true,head:false});
}
function csRefresh(){
 const list=panel.querySelector('.cs2-list');if(list)list.innerHTML=csRows();
 const facts=panel.querySelector('[data-cs-facts]');if(facts)facts.innerHTML=csFacts();
 const diffs=panel.querySelector('.cs2-diffs');if(diffs)diffs.innerHTML=AMB.difficulty.map(d=>{const on=circ.difficulty===d.id;return `<button type="button" class="cs2-diff${on?' is-on':''}" data-entry="csDiff" data-id="${d.id}" aria-pressed="${on}"><b>${esc(d.label)}</b><small>${esc(d.line)}</small></button>`;}).join('');
 const world=panel.querySelector('.cs2-world');if(world)world.innerHTML=csWorld();
 const m=panel.querySelector('[data-cs-home]');if(m)m.textContent=AMB.homeLabel(circ);
}
function csMoney(){const node=panel.querySelector('[data-cs-money]');if(node)node.textContent=W.money(missionMoney());}
/* ---- Confirm your journey, drawn to the reference sheet ------------------ */
const CFI={
 aim:'<circle cx="12" cy="12" r="7.6"/><circle cx="12" cy="12" r="3.1"/><path d="M12 4.4V1.8"/><path d="M12 22.2v-2.6"/><path d="M4.4 12H1.8"/><path d="M22.2 12h-2.6"/>',
 coins:'<ellipse cx="12" cy="6.4" rx="7.2" ry="2.9"/><path d="M4.8 6.4v4.4c0 1.6 3.2 2.9 7.2 2.9s7.2-1.3 7.2-2.9V6.4"/><path d="M4.8 10.8v4.4c0 1.6 3.2 2.9 7.2 2.9s7.2-1.3 7.2-2.9v-4.4"/>',
 globe:'<circle cx="12" cy="12" r="8.2"/><path d="M3.8 12h16.4"/><path d="M12 3.8c2.4 2.3 3.6 5.1 3.6 8.2s-1.2 5.9-3.6 8.2c-2.4-2.3-3.6-5.1-3.6-8.2S9.6 6.1 12 3.8Z"/>',
 bars:'<path d="M5.4 20v-5.6"/><path d="M12 20V9.4"/><path d="M18.6 20v-8.2"/>',
 scales:'<path d="M12 4.6v14.2"/><path d="M7.6 20.2h8.8"/><path d="M4.8 7.8h14.4"/><path d="M4.8 7.8 2.6 13.2a2.6 2.6 0 0 0 4.4 0L4.8 7.8Z"/><path d="M19.2 7.8l-2.2 5.4a2.6 2.6 0 0 0 4.4 0l-2.2-5.4Z"/>',
 pin:'<path d="M12 20.8c3.8-4.1 5.8-7.5 5.8-10.2a5.8 5.8 0 0 0-11.6 0c0 2.7 2 6.1 5.8 10.2Z"/><circle cx="12" cy="10.2" r="2.1"/>'
};
function cfIcon(name,size){size=size||19;const path=CFI[name]||CSI[name]||CVI[name]||'';
 return `<svg class="cv2-ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${path}</svg>`;}
function cfFacts(){
 const rows=[['cash','Starting Money',W.money(missionMoney())],['home','Housing',AMB.homeLabel(circ)],['case','Current Job',p.job],['family','Dependants',csDependants()],['heart','Relationship',p.marital],['pulse','Health','Fit']];
 return rows.map(([ic,label,value])=>`<div><i>${cfIcon(ic,19)}</i><span>${label}</span><b>${esc(value)}</b></div>`).join('');
}
function cfWorld(){
 const c=W.atlas.countries.find(x=>x.name===p.nation)||W.atlas.countries[0];
 return `<div><span>Starting Country</span><b class="cf2-flag">${g.TLWorldGuide.flag(c)}${esc(p.nation)}</b></div>
 <div><span>Starting City</span><b>${cfIcon('pin',16)}${esc(p.startCity||p.place||'')}</b></div>
 <div><span>Home District</span><b>${cfIcon('pin',16)}${esc(p.district||p.startCity||'')}</b></div>`;
}
function cfFoot(){
 return `<footer class="cv2-foot cf2-foot"><i class="cv2-footico" aria-hidden="true">${cvIcon('info',24)}</i><p>You're ready to begin. You can still adjust some of these settings later in the game (e.g. lifestyle, job, housing, relationships and career path).</p><button type="submit" class="cv2-go cf2-go"><i class="cf2-play" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M8 4.6 19.4 12 8 19.4V4.6Z" fill="currentColor"/></svg></i>Start My Journey</button></footer>`;
}
function confirmScreen(){
 const a=chosenAmbition(),sit=AMB.situationFor(circ),diff=AMB.difficultyOption(circ.difficulty),
  c=W.atlas.countries.find(x=>x.name===p.nation)||W.atlas.countries[0];
 paint('confirm','Career setup / Confirm and start','Confirm and start',`<div class="cv2 cf2">
  <div class="cv2-photo" aria-hidden="true">${art('overlook')}</div>
  <div class="cv2-shade" aria-hidden="true"></div>
  <form class="entry-form cv2-form cf2-form" novalidate>
   ${cvBar(3)}
   <div class="cf2-body">
    <section class="cf2-intro">
     <h1><span>Confirm</span><span>Your <em>Journey</em></span></h1>
     <i class="cv2-rule" aria-hidden="true"></i>
     <p>Review your choices and start your story in the Touchline world.</p>
    </section>
    <section class="cf2-review" aria-label="Your career so far">
     <article class="cf2-panel cf2-manager">
      <span class="cf2-portrait" aria-hidden="true">${portrait(p,'head')}</span>
      <div class="cf2-mcopy">
       <h2>${cfIcon('person',20)}Your Manager</h2>
       <b data-cf-name>${esc(p.name)||'Unnamed manager'}</b>
       <small>${g.TLWorldGuide.flag(c)}${esc(p.nation)} <i>|</i> Age ${p.age}</small>
       <small class="cf2-standing">${esc(STANDING.of(p).label)}</small>
      </div>
      <i class="cf2-crest" aria-hidden="true">${cvIcon('shield',120)}<em>TL26</em></i>
     </article>
     <div class="cf2-grid">
      <div class="cf2-col">
       <article class="cf2-panel cf2-ambition">
        <div class="cf2-card-photo" aria-hidden="true">${art(a.id==='existing'?'club':'ground')}</div>
        <h2>${cfIcon('aim',21)}Starting Ambition</h2>
        <b>${esc(a.label)}</b>
        <small>${club&&a.id==='existing'?`Taking over ${esc(club)}. `:''}${esc(a.short||a.line||'')}</small>
       </article>
       <article class="cf2-panel cf2-sit">
        <div class="cf2-card-photo" aria-hidden="true">${art('household')}</div>
        <h2>${cfIcon('coins',21)}Starting Situation</h2>
        <div class="cf2-facts">${cfFacts()}</div>
       </article>
      </div>
      <div class="cf2-col">
       <article class="cf2-panel cf2-life">
        <div class="cf2-card-photo" aria-hidden="true">${art('roads')}</div>
        <h2>${cfIcon('home',21)}Life Circumstance</h2>
        <b>${esc(sit.label)}</b>
        <small>${esc(sit.line)}</small>
       </article>
       <article class="cf2-panel cf2-world">
        <div class="cf2-card-photo" aria-hidden="true">${art('world')}</div>
        <h2>${cfIcon('globe',21)}World &amp; Location</h2>
        <div class="cf2-wrows">${cfWorld()}</div>
       </article>
       <article class="cf2-panel cf2-diff">
        <div class="cf2-card-photo" aria-hidden="true">${art('floodlights')}</div>
        <h2>${cfIcon('bars',21)}Difficulty</h2>
        <div class="cf2-dlevel">${cfIcon('scales',26)}<b>${esc(diff.label)}</b></div>
        <small>${esc(diff.detail||diff.line)}</small>
       </article>
      </div>
     </div>
    </section>
   </div>
   ${cfFoot()}
   <p role="status" class="entry-status"></p>
  </form>
 </div>`,{bare:true,head:false});
}
 async function prepare(v,then){path=v;paint('preparing','World office','Opening the world',`<div class="entry-loading">${mark(76)}<p role="status" class="entry-loading-line"></p><progress max="${Object.keys(W.nations).length}" value="0"></progress><small class="entry-loading-note">Every nation builds its own league table before you arrive.</small></div>`);const version=generation,total=Object.keys(W.nations).length;for(const [i,n] of Object.keys(W.nations).entries()){if(generation!==version)return;panel.querySelector('[role=status]').textContent=`Checking the league table in ${n}`;panel.querySelector('.entry-loading-note').textContent=`${i+1} of ${total} football nations ready`;W.table(n,0);panel.querySelector('progress').value=i+1;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));}(then||profiles)();}
 const face=x=>`<span class="entry-person-face" aria-hidden="true">${portrait(x.profile,'head')}</span>`;
 const person=(x,cmd)=>`<div class="entry-person"><button type="button" class="entry-person-main" data-entry="${cmd}" data-id="${esc(x.id)}">${face(x)}<span class="entry-person-copy"><b>${esc(x.profile.name)}</b><small>${esc(x.profile.job)} · ${esc(x.profile.nation)}</small><small>Day ${x.day} · ${esc(W.date(x.day))}</small></span></button>${button('removeFile','Delete',`class="entry-person-del" data-id="${esc(x.id)}" aria-label="Delete ${esc(x.profile.name)} from this device"`)}</div>`;
 /* A new save should not have to invent a manager. Every manager already on this device can
    be picked up here, mid-flow, and the standing it carries is the one its background earns. */
 function savedManagers(){const seen=new Map();for(const slot of slots){const pr=slot.profile;if(!pr?.name?.trim())continue;const key=[pr.name,pr.nation,pr.age,pr.job].join('|');if(!seen.has(key))seen.set(key,slot);}return [...seen.values()];}
 function managerPicker(notice=''){
  const list=savedManagers();
  const stepName=['Starting ambition','Create manager','Starting circumstances','Confirm and start'];
  const chips=stepName.map((name,n)=>`<li${n===1?' aria-current="step"':''}><span class="entry-step-dot" aria-hidden="true">${n+1}</span><span>${name}</span></li>`).join('<li class="entry-step-join" aria-hidden="true"><i></i></li>');
  paint('managers','Manager file / Load a manager','Load a manager',`<div class="entry-ambitions-scene" aria-hidden="true">${art('dressing')}</div>
   <header class="entry-ambition-bar">
    <span class="entry-ambition-brand">${mark(30)}<span><b>TOUCHLINE<em>26</em></b><small>Football · life · legacy</small></span></span>
    <ol class="entry-steps" aria-label="Career setup">${chips}</ol>
    ${button('backToEditor','Back to the manager','class="entry-ghost entry-back"')}
   </header>
   <div class="entry-ambition-head">
    <h1 class="entry-ambition-title"><span>Load a</span><span>saved <em>manager</em></span></h1>
    <p class="entry-ambition-lead">A manager already on this device. The file brings the name, the face, the nation and the background across; the ambition, the circumstances and everything after them belong to this new career.</p>
   </div>
   ${list.length?`<div class="entry-managers" role="radiogroup" aria-label="Saved managers">${list.map(x=>`<button type="button" class="entry-manager" data-entry="useManager" data-id="${esc(x.id)}"><span class="entry-manager-face" aria-hidden="true">${portrait(x.profile,'head')}</span><span class="entry-manager-copy"><b>${esc(x.profile.name)}</b><small>${esc(x.profile.job)} · ${esc(x.profile.nation)}</small><small>${esc(STANDING.of(x.profile).label)} · age ${x.profile.age}</small></span><i class="entry-manager-go" aria-hidden="true">${icon('go')}</i></button>`).join('')}</div>`:`<div class="entry-blank"><div class="entry-blank-copy"><p class="entry-lead">No manager file on this device yet. Build one on this screen and it will be waiting for every career you start after it.</p><div class="entry-actions">${button('backToEditor','Build a manager','class="entry-cta"')}</div></div><div class="entry-blank-figure" aria-hidden="true">${portrait({...defaults},true)}</div></div>`}
   <p role="status" class="entry-status">${esc(notice)}</p>`,{bare:true,head:false});
 }
 function archive(){const last=g.TLCareerFiles.removed(localStorage);
  paint('archive','Local saves','Career files',`${slots.length?`<div class="entry-persons">${slots.map(x=>person(x,'resume')).join('')}</div>`:`<p class="entry-lead">No local career on this device. Start a new game and it will be saved here.</p>`}${last?`<div class="entry-recover"><small>Recovery slot</small>${button('undoFile',`Restore ${esc(last.profile.name)} · day ${last.day}`,`data-id="${esc(last.id)}"`)}</div>`:''}<div class="entry-actions">${button('menu','Back to career centre')}${button('new','Start a new game')}</div>`);
 }
 function profiles(){
  const create=`<button type="button" class="entry-person-main entry-person-new" data-entry="blank"><span class="entry-person-face entry-person-face--new" aria-hidden="true">${mark(40)}</span><span class="entry-person-copy"><b>${slots.length?'Create another manager':'Create a profile'}</b><small>Manager licence · 2026</small><small>Name, nation, look, background</small></span></button>`;
  paint('profiles','Manager file','Choose a manager',slots.length
   ?`<p class="entry-lead">A new career, a new start. Keep the manager you already built, or draw a new one.</p><div class="entry-persons">${create}${slots.map(x=>person(x,'reuse')).join('')}</div><div class="entry-actions">${button('paths','Back to the ambitions')}</div>`
   :`<div class="entry-blank"><div class="entry-blank-copy"><p class="entry-lead">No manager licence on this device yet. Your licence carries your name, home nation, look and background: start new careers with it and it stays with you.</p><button type="button" class="entry-cta" data-entry="blank"><span>Create a profile</span><i aria-hidden="true">${icon('ball')}</i></button><div class="entry-actions">${button('paths','Back to the ambitions')}</div></div><div class="entry-blank-figure" aria-hidden="true">${portrait({...defaults},true)}</div></div>`);
 }
 /* ---- Create manager, drawn to the reference sheet ------------------------ */
const CVI={
 person:'<path d="M12 12.4a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"/><path d="M4.9 20.6c.7-3.7 3.5-5.6 7.1-5.6s6.4 1.9 7.1 5.6"/>',
 book:'<path d="M12 6.5C10.2 5.2 7.9 4.7 5 5.1v13c2.9-.4 5.2.1 7 1.4 1.8-1.3 4.1-1.8 7-1.4v-13c-2.9-.4-5.2.1-7 1.4Z"/><path d="M12 6.5v13"/>',
 chart:'<path d="M6 20v-6"/><path d="M12 20V8.5"/><path d="M18 20v-9.5"/>',
 head:'<path d="M14.6 20.6h-2.9c-2.9 0-5-2.2-5-5.1 0-1.3.4-2.1 1-3-.9-2.2-.4-4.5 1.4-5.8 2-1.6 5-1.4 6.8.4 1.7 1.7 2 4.2 1 6.3.6.9 1 1.7 1 3 0 1.9-.6 3.3-1.6 4.2"/>',
 heart:'<path d="M12 20.2S4.8 15.8 4.8 11a4 4 0 0 1 7.2-2.5A4 4 0 0 1 19.2 11c0 4.8-7.2 9.2-7.2 9.2Z"/>',
 cap:'<path d="M3.2 9.4 12 5l8.8 4.4L12 13.8 3.2 9.4Z"/><path d="M7 11.5V16c0 1.5 2.2 2.6 5 2.6s5-1.1 5-2.6v-4.5"/><path d="M20.4 10v4.6"/>',
 star:'<path d="m12 4.6 2.3 4.7 5.2.8-3.8 3.7.9 5.2-4.6-2.5-4.6 2.5.9-5.2L4.5 10.1l5.2-.8L12 4.6Z"/>',
 trend:'<path d="M5 19v-5"/><path d="M10 19V9.5"/><path d="M15 19v-6.5"/><path d="M20 19V7"/>',
 team:'<path d="M8.5 11.4a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"/><path d="M2.9 19.6c.6-3 2.9-4.6 5.6-4.6s5 1.6 5.6 4.6"/><path d="M15.8 6.2a2.6 2.6 0 0 1 0 5"/><path d="M17.2 15.2c2 .4 3.4 1.9 3.9 4.4"/>',
 shuffle:'<path d="M4 7.2h2.9l9.4 9.6H20"/><path d="M4 16.8h2.9l3.1-3.2"/><path d="m14.2 9.9 1.6-2.7"/><path d="M17.4 4.8 20 7.2l-2.6 2.4"/><path d="M17.4 14.4 20 16.8l-2.6 2.4"/>',
 info:'<circle cx="12" cy="12" r="8.3"/><path d="M12 11.2v5.1"/><path d="M12 8.1h.01"/>',
 panel:'<rect x="4.2" y="5.4" width="15.6" height="13.2" rx="2"/><path d="M4.2 9.3h15.6"/><path d="M7 7.4h.01"/>',
 pencil:'<path d="M5 19h3.1l9.2-9.2a2.1 2.1 0 0 0-3-3L5 16v3Z"/><path d="m13.6 7.5 3 3"/>',
 shield:'<path d="M12 3.6 18.8 6v6.1c0 3.9-2.7 6.9-6.8 8.3-4.1-1.4-6.8-4.4-6.8-8.3V6L12 3.6Z"/>',
 check:'<path d="m5.6 12.4 4.1 4.1 8.7-8.9"/>',
 arrow:'<path d="M4.4 12h14.2"/><path d="m13.4 6.4 5.9 5.6-5.9 5.6"/>',
 back:'<path d="M19.6 12H5.4"/><path d="M10.6 6.4 4.7 12l5.9 5.6"/>'};
function cvIcon(name,size){size=size||18;return `<svg class="cv2-ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${CVI[name]||''}</svg>`;}
const CV_PRESETS=[
 {skin:'Brown',face:'Oval',hair:'Short crop',beard:'Beard',accessory:'None'},
 {skin:'Deep',face:'Square',hair:'Buzz cut',beard:'Stubble',accessory:'None'},
 {skin:'Tan',face:'Round',hair:'Short crop',beard:'Goatee',accessory:'Glasses'},
 {skin:'Light',face:'Oval',hair:'Swept',beard:'None',accessory:'None'},
 {skin:'Deep',face:'Oval',hair:'Buzz cut',beard:'Moustache',accessory:'None'},
 {skin:'Brown',face:'Round',hair:'Bun',beard:'None',accessory:'Glasses'}];
/* Languages are the world's own. A manager speaks the tongue of the country they came up in,
   and the list offers the five football languages a club will ask about. */
const CV_TONGUES={England:'English',Spain:'Spanish',Italy:'Italian',Germany:'German',France:'French',Netherlands:'Dutch',Portugal:'Portuguese',Turkey:'Turkish',Poland:'Polish',Brazil:'Portuguese',Argentina:'Spanish',Colombia:'Spanish',"United States":'English',Mexico:'Spanish',Japan:'Japanese',"Saudi Arabia":'Arabic',Ghana:'English',Nigeria:'English',Egypt:'Arabic',Kenya:'Swahili'};
const cvTongue=name=>CV_TONGUES[name]||'English';
/* The tongues a dressing room actually speaks, not five invented ones. */
const CV_LANGS=['English','French','Spanish','Portuguese','German','Italian','Dutch','Polish','Turkish','Japanese','Arabic','Twi'];
const CV_MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const CV_JOB_NOTES={Unemployed:'No club, no salary. You begin with time on your hands.',
 'Former footballer':'A playing career behind you and a name the game already knows.',
 'Former international':'A career at the very top of the game, and a face the press already know.',
 'Corporate official':'A career outside football, and money behind you.',
 'Community coach':'Years on local pitches, and a licence to build.'};
let cvTab='preset',cvSection='personal';
function cvCountry(name){return W.atlas.countries.find(c=>c.name===name)||W.atlas.countries[0];}
function cvPlaces(name){const c=cvCountry(name);return (c.settlements||c.places||[]).map(x=>x.name);}
function cvAge(){const b=p.dob||{d:14,m:3,y:1998},now=new Date(Date.UTC(2026,6,1));let a=now.getUTCFullYear()-b.y;const m=now.getUTCMonth()+1;if(m<b.m||(m===b.m&&now.getUTCDate()<b.d))a--;return a;}
function cvSeed(){
 p.lang=p.lang||cvTongue(p.nation);
 p.homeNation=p.homeNation||p.nation;
 const places=cvPlaces(p.nation);
 if(!p.place||!places.includes(p.place))p.place=places[0]||cvCountry(p.nation).capital;
 if(!p.dob){p.dob={d:14,m:3,y:2026-(p.age||28)};}
 if(p.age!==cvAge())p.age=cvAge();
}
function cvNationSelect(name,value){
 const c=cvCountry(value);
 return `<span class="cv2-flagsel">${g.TLWorldGuide.flag(c)}<select class="cv2-input" name="${name}" aria-label="${name==='nation'?'Nationality':'Home nation'}">${W.atlas.countries.map(x=>`<option value="${esc(x.name)}"${x.name===value?' selected':''}>${esc(x.name)}</option>`).join('')}</select></span>`;
}
function cvRow(label,control){return `<div class="cv2-field"><span class="cv2-flabel">${label}</span><span class="cv2-ctl">${control}</span></div>`;}
function cvDob(){
 const b=p.dob,days=Array.from({length:31},(_,i)=>i+1),years=[];for(let y=2008;y>=1940;y--)years.push(y);
 const sel=(name,list,fmt,cur)=>`<select class="cv2-input" name="${name}" aria-label="${name==='dobD'?'Day':name==='dobM'?'Month':'Year'}">${list.map(v=>`<option value="${v}"${(+cur||0)===v?' selected':''}>${fmt(v)}</option>`).join('')}</select>`;
 return `<span class="cv2-dob">${sel('dobD',days,v=>v,b.d)}${sel('dobM',CV_MONTHS.map((m,i)=>i+1),v=>CV_MONTHS[v-1],b.m)}${sel('dobY',years,v=>v,b.y)}<small>Age: <b data-cv-age>${p.age}</b></small></span>`;
}
function cvGender(){return `<span class="cv2-radios">${['Male','Female'].map(v=>`<label class="cv2-radio"><input type="radio" name="gender" value="${v}"${p.gender===v?' checked':''}><i aria-hidden="true"></i>${v}</label>`).join('')}</span>`;}
function cvPersonal(){
 return `<div class="cv2-panel-head">${cvIcon('panel',20)}Personal Details</div>
 <div class="cv2-fields">
  ${cvRow('Full Name',`<span class="cv2-namewrap"><input class="cv2-input" name="name" value="${esc(p.name)}" maxlength="48" autocomplete="off" placeholder="Enter your name" aria-label="Full name"><i class="cv2-pencil" aria-hidden="true">${cvIcon('pencil',15)}</i></span>`)}
  ${cvRow('Preferred Language',`<select class="cv2-input" name="lang" aria-label="Preferred language">${CV_LANGS.map(v=>`<option${p.lang===v?' selected':''}>${v}</option>`).join('')}</select>`)}
  ${cvRow('Nationality',cvNationSelect('nation',p.nation))}
  ${cvRow('Home Nation <button type="button" class="cv2-info" data-entry="countries" title="Explore countries" aria-label="Explore countries">'+cvIcon('info',15)+'</button>',cvNationSelect('homeNation',p.homeNation))}
  ${cvRow('Date of Birth',cvDob())}
  ${cvRow('Place of Birth',`<select class="cv2-input" name="place" aria-label="Place of birth">${cvPlaces(p.nation).map(v=>`<option${p.place===v?' selected':''}>${esc(v)}</option>`).join('')}</select>`)}
  ${cvRow('Gender',cvGender())}
 </div>`;
}
function cvBackground(){
 const jobs=Object.keys(W.careers);
 return `<div class="cv2-panel-head">${cvIcon('book',20)}Background</div>
 <p class="cv2-note">Where you come from sets the money you arrive with and what the game already assumes you know.</p>
 <div class="cv2-jobs">${jobs.map(j=>`<label class="cv2-job"><input type="radio" name="job" value="${esc(j)}"${p.job===j?' checked':''}><span><b>${esc(j)}</b><small>${esc(CV_JOB_NOTES[j]||'')}</small></span><i class="cv2-jobtick" aria-hidden="true">${cvIcon('check',15)}</i></label>`).join('')}</div>
 <p class="cv2-standing" data-cv-standing>${cvStanding()}</p>`;
}
function cvProfilePanel(){
 const c=cvCountry(p.nation);
 return `<div class="cv2-panel-head">${cvIcon('chart',20)}Manager Profile</div>
 <dl class="cv2-profile">
  <div><dt>Name</dt><dd>${esc(p.name)||'Unnamed manager'}</dd></div>
  <div><dt>Age</dt><dd>${p.age}</dd></div>
  <div><dt>Nationality</dt><dd>${g.TLWorldGuide.flag(c)} ${esc(c.name)}</dd></div>
  <div><dt>Home nation</dt><dd>${g.TLWorldGuide.flag(cvCountry(p.homeNation))} ${esc(p.homeNation)}</dd></div>
  <div><dt>Place of birth</dt><dd>${esc(p.place)}</dd></div>
  <div><dt>Beginning</dt><dd>${esc(chosenAmbition().label)}</dd></div>
  <div><dt>Qualification</dt><dd>None (to be earned)</dd></div>
  <div><dt>Reputation</dt><dd>Unknown</dd></div>
 </dl>`;
}
function cvLife(){
 return `<div class="cv2-panel-head">${cvIcon('heart',20)}Life &amp; Interests</div>
 <div class="cv2-life">
  <fieldset class="cv2-choice"><legend>Marital status</legend><div class="cv2-radios">${['Single','Married'].map(v=>`<label class="cv2-radio"><input type="radio" name="marital" value="${v}"${p.marital===v?' checked':''}><i aria-hidden="true"></i>${v}</label>`).join('')}</div></fieldset>
  <div class="cv2-family" data-family ${p.marital==='Single'?'hidden':''}><span class="cv2-flabel">Children</span><input class="cv2-input cv2-count" type="number" name="count" value="${p.children.length}" min="0" max="12" aria-label="Children"><div data-children class="cv2-kids"></div></div>
 </div>`;
}
function cvSectionPanel(){
 if(cvSection==='background')return cvBackground();
 if(cvSection==='profile')return cvProfilePanel();
 if(cvSection==='life')return cvLife();
 return cvPersonal();
}
function cvNav(){
 const items=[['personal','Personal Details','person'],['background','Background','book'],['profile','Manager Profile','chart'],['personality','Personality','head'],['life','Life & Interests','heart']];
 return items.map(([k,label,ic])=>k==='personality'
  ?`<button type="button" class="cv2-navbtn" data-entry="cvLater" disabled>${cvIcon(ic,20)}${label}</button>`
  :`<button type="button" class="cv2-navbtn" data-entry="cvSection" data-section="${k}" aria-current="${cvSection===k}">${cvIcon(ic,20)}${label}</button>`).join('');
}
function cvTiles(){
 if(cvTab==='preset')return CV_PRESETS.map((preset,i)=>({key:'preset',val:i,look:{...p,...preset},label:'Preset '+(i+1)}));
 if(cvTab==='face')return W.faces.map(v=>({key:'face',val:v,look:{...p,face:v},label:v+' face'}));
 if(cvTab==='hair')return hairStyles.map(v=>({key:'hair',val:v,look:{...p,hair:v},label:v}));
 if(cvTab==='beard')return beardStyles.map(v=>({key:'beard',val:v,look:{...p,beard:v},label:v}));
 if(cvTab==='mood')return ['Steady','Warm','Focused','Dry'].map(v=>({key:'expression',val:v,look:{...p,expression:v},label:v}));
 return [...W.skins.map(v=>({key:'skin',val:v,look:{...p,skin:v},label:v+' skin'})),
  ...['None','Glasses'].map(v=>({key:'accessory',val:v,look:{...p,accessory:v},label:v==='None'?'No glasses':'Glasses'}))];
}
function cvIsOn(t){
 if(t.key==='preset'){const q=CV_PRESETS[t.val];return p.preset===t.val&&q.skin===p.skin&&q.face===p.face&&q.hair===(p.hair||'Short crop')&&q.beard===(p.beard||'None')&&q.accessory===(p.accessory||'None');}
 if(t.key==='hair')return (p.hair||'Short crop')===t.val;
 if(t.key==='beard')return (p.beard||'None')===t.val;
 if(t.key==='expression')return expressionOf(p)===t.val;
 if(t.key==='accessory')return (p.accessory||'None')===t.val;
 return p[t.key]===t.val;
}
function cvLookPanel(){
 const tabs=[['preset','Preset'],['face','Face'],['hair','Hair'],['beard','Beard'],['mood','Mood'],['extras','Extras']];
 const tiles=cvTiles(),on=tiles.find(cvIsOn);
 return `<div class="cv2-look-head">${cvIcon('person',20)}Appearance</div>
 <div class="cv2-tabs">${tabs.map(([k,t])=>`<button type="button" class="cv2-tab" aria-pressed="${cvTab===k}" data-entry="cvTab" data-tab="${k}">${t}</button>`).join('')}</div>
 <div class="cv2-stripwrap">
  <button type="button" class="cv2-arrow cv2-arrow--back" data-entry="cvScroll" data-dir="-1" aria-label="Previous looks">${cvIcon('back',22)}</button>
  <div class="cv2-strip" data-cv-strip>${tiles.map(t=>`<button type="button" class="cv2-tile${cvIsOn(t)?' is-on':''}" data-entry="cvPick" data-key="${t.key}" data-val="${t.val}" aria-pressed="${cvIsOn(t)}" title="${esc(t.label)}"><span class="hc-sr">${esc(t.label)}</span>${portrait(t.look,true)}${cvIsOn(t)?`<i class="cv2-tick" aria-hidden="true">${cvIcon('check',13)}</i>`:''}</button>`).join('')}</div>
  <button type="button" class="cv2-arrow" data-entry="cvScroll" data-dir="1" aria-label="More looks">${cvIcon('arrow',22)}</button>
 </div>`;
}
function cvBust(){return `<svg class="cv2-bustsvg" viewBox="0 0 64 78" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="32" cy="24" r="13"/><path d="M8 74c3.6-16 12.4-23 24-23s20.4 7 24 23"/></svg>`;}
/* Who already knows this manager, straight from the background that was chosen.
   Nothing else in the flow sets it, because nothing else is a record of anything. */
function cvStanding(){const st=STANDING.of(p);return `Media standing · <b>${esc(st.label)}</b>. ${esc(st.note)}`;}
function cvSummaryRow(ic,label,value){return `<div class="cv2-row">${cvIcon(ic,20)}<span>${label}</span><b>${esc(value)}</b></div>`;}
function cvSummary(){const c=cvCountry(p.nation);
 return `<h2>Profile Summary</h2>
 <div class="cv2-id"><span class="cv2-bust">${cvBust()}</span><div class="cv2-idcopy"><b data-cv-name>${esc(p.name)||'Unnamed manager'}</b><small>${g.TLWorldGuide.flag(c)} ${esc(c.name)} <i>|</i> Age <span data-cv-age2>${p.age}</span></small></div><span class="cv2-shield" aria-hidden="true">${cvIcon('shield',64)}<em>TL26</em></span></div>
 <div class="cv2-rows">${cvSummaryRow('cap','Qualification','None (to be earned)')}${cvSummaryRow('star','Past Experience',p.job)}${cvSummaryRow('trend','Media standing',STANDING.of(p).label)}${cvSummaryRow('team','Starting Status',chosenAmbition().label)}</div>
 ${slots.length?`<button type="button" class="cv2-reuse" data-entry="loadManager">${cvIcon('person',18)}Load a saved manager</button>`:''}`;
}
function cvRail(current){
 const items=[['Starting Ambition'],['Create Manager'],['Starting Circumstances'],['Confirm &amp; Start']].map(([t],i)=>[t,i<current?'done':i===current?'active':'next']);
 return `<ol class="cv2-rail" aria-label="Career setup">${items.map(([t,s],i)=>`<li class="cv2-step is-${s}"${s==='active'?' aria-current="step"':''}><span class="cv2-dot">${s==='done'?cvIcon('check',14):i+1}</span>${s==='active'?`<b>${t}</b>`:`<span>${t}</span>`}</li>`).join('<li class="cv2-join" aria-hidden="true"><i></i></li>')}</ol>`;
}
function cvBar(current){
 const steps=[['Starting Ambition'],['Create Manager'],['Starting Circumstances'],['Confirm &amp; Start']];
 const items=steps.map(([t],i)=>[t,i<current?'done':i===current?'active':'next']);
 return `<header class="cv2-bar">
  <span class="cv2-brand"><span class="entry-mark" style="width:30px;height:30px;border-radius:7px"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" style="width:58%;height:58%;fill:currentColor"><use href="#tl-i-mark"/></svg></span><span class="cv2-brandtype"><b>TOUCHLINE<em>26</em></b><small>FOOTBALL &middot; LIFE &middot; LEGACY</small></span></span>
  ${cvRail(current)}
  <button type="button" class="cv2-back" data-entry="previous">${cvIcon('back',20)}Back</button>
 </header>`;
}
function cvFoot(){
 return `<footer class="cv2-foot"><i class="cv2-footico" aria-hidden="true">${cvIcon('info',22)}</i><p>This is your starting identity. Your skills, reputation and background will grow through your choices, experiences and the life you build in the game.</p><button type="button" class="cv2-ghost" data-entry="cvRandom">${cvIcon('shuffle',18)}Randomise</button><button type="submit" class="cv2-go">Continue ${cvIcon('arrow',20)}</button></footer>`;
}
function editor(){
 cvSeed();
 paint('editor','','',`<div class="cv2">
  <div class="cv2-photo" aria-hidden="true">${art('dressing')}</div>
  <div class="cv2-shade" aria-hidden="true"></div>
  <div class="cv2-figure" aria-hidden="true">${portrait(p,true)}</div>
  <form class="entry-form cv2-form" novalidate>
   ${cvBar(1)}
   <div class="cv2-body">
    <section class="cv2-intro"><h1><span>Create your</span><em>Manager</em></h1><i class="cv2-rule" aria-hidden="true"></i><p>Build the person you will become in the Touchline world. Set your identity, background and early profile.</p></section>
    <section class="cv2-look" aria-label="Appearance">${cvLookPanel()}</section>
    <div class="cv2-mid"><nav class="cv2-nav" aria-label="Manager file">${cvNav()}</nav><section class="cv2-panel" aria-live="polite">${cvSectionPanel()}</section><aside class="cv2-summary">${cvSummary()}</aside></div>
   </div>
   ${cvFoot()}
   <p role="status" class="entry-status"></p>
  </form>
 </div>`,{bare:true,head:false});
 if(cvSection==='life')children();
}
function children(){const host=panel.querySelector('[data-children]');if(!host)return;host.innerHTML=p.children.map((x,i)=>chips('child'+i,'Child '+(i+1),['Girl','Boy'],{['child'+i]:x})).join('');}
function cvMid(){
 const mid=panel.querySelector('.cv2-mid');if(!mid)return;
 mid.innerHTML=`<nav class="cv2-nav" aria-label="Manager file">${cvNav()}</nav><section class="cv2-panel" aria-live="polite">${cvSectionPanel()}</section><aside class="cv2-summary">${cvSummary()}</aside>`;
 if(cvSection==='life')children();
}
function cvLookRefresh(){const node=panel.querySelector('.cv2-look');if(node)node.innerHTML=cvLookPanel();}
function cvFigure(){const node=panel.querySelector('.cv2-figure');if(node)node.innerHTML=portrait(p,true);}
function cvChange(n,v){
 if(n==='name'){p.name=v;const t=panel.querySelector('[data-cv-name]');if(t)t.textContent=v||'Unnamed manager';return;}
 if(n==='lang'){p.lang=v;return;}
 if(n==='place'){p.place=v;return;}
 if(n==='nation'){p.nation=v;p.homeNation=v;const places=cvPlaces(v);p.place=places[0]||cvCountry(v).capital;cvMid();return;}
 if(n==='homeNation'){p.homeNation=v;cvMid();return;}
 if(n==='dobD'||n==='dobM'||n==='dobY'){p.dob={...p.dob,[n.slice(3).toLowerCase()]:+v};p.age=cvAge();const a=panel.querySelector('[data-cv-age]'),b=panel.querySelector('[data-cv-age2]');if(a)a.textContent=p.age;if(b)b.textContent=p.age;return;}
 if(n==='count'){const count=Math.min(12,Math.max(0,Math.floor(+v)||0));p.children=Array.from({length:count},(_,i)=>p.children[i]||'Girl');children();return;}
 if(n.startsWith('child')){p.children[+n.slice(5)]=v;return;}
 p[n]=v;
 if(n==='marital'){if(v==='Single'){p.children=[];}cvMid();return;}
 cvMid();
}
function cvRandomise(){
 const preset=CV_PRESETS[Math.floor(Math.random()*CV_PRESETS.length)];
 Object.assign(p,preset,{preset:CV_PRESETS.indexOf(preset)});
 cvLookRefresh();cvFigure();cvMid();
}
 function countries(){const atlas=W.atlas,c=atlas.countries.find(x=>x.name===preview)||atlas.countries[0],zone=atlas.continents.find(x=>x.name===region),F=g.TLFASeason,profile=F.profiles[c.name],artKey={'Europe':'club','Africa':'pitch','North America':'world','Asia':'roads','South America':'life'}[region],wage=F.salary(c.name,100),sibs=atlas.countries.filter(n=>n.continent===region),here=Math.max(0,sibs.findIndex(n=>n.name===c.name)),month=new Date(Date.UTC(2026,profile[0]-1,1)).toLocaleString('en-GB',{month:'long',timeZone:'UTC'}),money=F.salary(c.name,W.careers[p.job]||0),text=profile[5]||'',
 // The nation's story types itself out one word at a time: 118 ms a word, a breath at every full stop.
 words=(()=>{let at=200,q=[];for(const line of String(text).match(/[^.!?]+[.!?]*/g)||[text]){const row=line.trim().split(/\s+/).filter(Boolean);if(!row.length)continue;for(const w of row){q.push([w,at]);at+=118;}at+=430;}return q;})(),
 last=words.length?words[words.length-1][1]+520:0,assoc=atlas.majorAssociations[c.name];
 paint('countries','Manager file / World guide','Choose your home country',`<nav class="nation-zones" aria-label="Continent">${atlas.continents.map(z=>button('region',esc(z.name),`data-zone="${esc(z.name)}" aria-pressed="${region===z.name}"`)).join('')}</nav><div class="nation-layout"><nav class="nation-list" aria-label="Countries in ${esc(region)}">${sibs.map(n=>button('inspect',`${g.TLWorldGuide.flag(n)} <b>${esc(n.code)}</b> ${esc(n.name)}`,`data-nation="${esc(n.name)}" aria-pressed="${n.name===c.name}"`)).join('')}<small class="nation-count">${here+1} of ${sibs.length}</small></nav><article class="nation-dossier"><header class="sq-banner">${art(artKey)}<div><small>${esc(c.continent)} · ${esc(c.code)}</small><h2>${esc(c.name)}</h2><span>Capital · ${esc(c.capital)}</span></div></header><section class="guide-note guide-life"><h3>Life in ${esc(c.name)}</h3><p class="nation-story"><span class="hc-sr">${esc(text)}</span><span aria-hidden="true">${words.map(([w,at])=>`<span class="nation-word" style="--at:${at}ms">${esc(w)}</span>`).join(' ')}</span></p><p class="nation-capital" style="--at:${last}ms"><b>About ${esc(c.capital)}:</b> ${esc(F.identity(c.name,c.capital))}</p></section><div class="nation-facts"><section class="guide-note guide-economy"><h3>Pay and prices</h3><dl class="guide-facts"><div><dt>One regular shift</dt><dd>${W.money(wage)}</dd></div><div><dt>Your starting money (${esc(p.job)})</dt><dd>${W.money(money)}</dd></div></dl></section><section class="guide-note guide-calendar"><h3>Football calendar</h3><dl class="guide-facts"><div><dt>First weekend</dt><dd>${profile[1]} ${month}</dd></div><div><dt>Cup for this continent</dt><dd>${esc(zone.competition)}</dd></div><div><dt>Clubs</dt><dd>${c.members.length}${assoc?' · FA cap 20':''}</dd></div></dl></section></div></article></div><div class="nation-choose"><div><small>Home nation</small><b>${esc(p.nation)} now${preview!==p.nation?` · ${esc(c.name)} chosen`:''}</b></div><div class="nation-choose-acts">${button('cancelCountry','Keep '+esc(p.nation))}${button('confirmCountry','Make '+esc(c.name)+' my home')}</div></div>`);}
 panel.addEventListener('input',e=>{const n=e.target.name,v=e.target.value;if(!n)return;const status=panel.querySelector('.entry-status');if(status)status.textContent='';if(screen==='editor'){cvChange(n,v);return;}if(n==='count'){const count=Math.min(12,Math.max(0,Math.floor(+v)||0));p.children=Array.from({length:count},(_,i)=>p.children[i]||'Girl');children();}else if(n.startsWith('child'))p.children[+n.slice(5)]=v;else p[n]=['height','age'].includes(n)?+v:v;
  if(n==='marital'){const fam=panel.querySelector('[data-family]');if(fam)fam.hidden=v==='Single';if(v==='Single'){p.children=[];panel.querySelector('[name=count]').value=0;children();}}
  if(screen==='circumstances'){
   if(n==='csNation'){p.nation=v;p.startCity=cvPlaces(v)[0];p.district=cvPlaces(v)[1]||p.startCity;csRefresh();return;}
   if(n==='csCity'){p.startCity=v;return;}
   if(n==='csDistrict'){p.district=v;return;}
  }
  if(n==='money'||n==='home'){circ[n]=v;const arrival=panel.querySelector('[data-arrival]');if(arrival)arrival.textContent=W.money(missionMoney());return;}});
 panel.addEventListener('submit',e=>{e.preventDefault();const form=e.target,status=form.querySelector('[role=status]');
  if(screen==='confirm'){try{create({...p,path:chosenAmbition().path,ambition:chosenAmbition().id,takeover:chosenAmbition().id==='existing'?club:null,circumstances:{...circ}});}catch(err){status.textContent=err.message;}return;}
  if(screen==='editor'){const name=form.querySelector('[name=name]');p.age=cvAge();
   if(!String(p.name||'').trim()){status.textContent='Give the manager a name.';name.focus();return;}
   if(!(p.age>=18&&p.age<=90)){status.textContent='Enter a date of birth between the ages of 18 and 90.';const y=form.querySelector('[name=dobY]');if(y)y.focus();return;}
   return circumstances();}
  if(screen==='circumstances')return confirmScreen();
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
}if(['removeFile','undoFile'].includes(cmd)){const undo=cmd==='undoFile',id=b.dataset.id,c=undo?g.TLCareerFiles.removed(localStorage):slots.find(x=>x.id===id);if(!c)return;if(await g.TLCareerFiles.confirm(undo?`Return ${c.profile.name}, day ${c.day}, to your local careers?`:`Remove ${c.profile.name}, day ${c.day}, from this device? This replaces the last deleted career in recovery. Cloud saves and other profiles stay untouched.`,undo?'Restore local career':'Delete local career',undo?'Restore career':'Delete career')){try{g.TLCareerFiles[undo?'restore':'remove'](localStorage,id);slots.splice(0,slots.length,...JSON.parse(localStorage.getItem('touchline.careers.v2')));screen==='archive'?archive():(screen==='profiles'?profiles():menu());}catch(err){await g.TLCareerFiles.confirm(err.message,'Career files','Close');}}return;}if(cmd==='resume')return load(b.dataset.id);if(cmd==='new')return ambitions();if(cmd==='ambitions')return ambitions();if(cmd==='paths')return ambitions();if(['found','apply'].includes(cmd))return ambitions(cmd==='found'?'own':'staff');if(cmd==='loadManager')return managerPicker();
if(cmd==='useManager'){const slot=slots.find(x=>x.id===b.dataset.id);if(!slot)return managerPicker('That file is not on this device any more.');try{p=W.reuseProfile(p,slot.profile);step=0;editor();}catch(err){managerPicker(err.message);}return;}
if(cmd==='backToEditor'){return editor();}
if(cmd==='pickAmbition'){const a=AMB.ambition(b.dataset.id);if(!a||a.locked)return;ambition=b.dataset.id;markAmbition(ambition);return;}if(cmd==='pickLeague'){league=b.dataset.nation;club='';clubPaint();return;}if(cmd==='pickClub'){club=b.dataset.club;for(const x of panel.querySelectorAll('[data-entry="pickClub"]')){const on=x.dataset.club===club;x.classList.toggle('is-chosen',on);x.setAttribute('aria-checked',String(on));}const note=panel.querySelector('[data-club-note]');if(note)note.textContent='You will take over '+club+'.';const next=panel.querySelector('[data-entry="takeClub"]');if(next)next.disabled=false;return;}if(cmd==='takeClub')return prepare(chosenAmbition().path,()=>{p={...defaults};p.children=[];step=0;editor();});if(cmd==='chooseAmbition'){if(chosenAmbition().id==='existing')return clubPick();return prepare(chosenAmbition().path,()=>{p={...defaults};p.children=[];step=0;editor();});}
if(cmd==='customStart'){if(chosenAmbition().id==='existing'&&!club)return clubPick();return prepare(chosenAmbition().path);}if(cmd==='csPick'){const s=AMB.situations.find(x=>x.id===b.dataset.id);if(s){circ.situation=s.id;circ.money=s.money;circ.home=s.home;}csRefresh();return;}if(cmd==='csDiff'){circ.difficulty=b.dataset.id;csRefresh();return;}if(cmd==='editManager'){return editor();}if(cmd==='cvTab'){cvTab=b.dataset.tab;cvLookRefresh();return;}if(cmd==='cvPick'){const k=b.dataset.key,val=b.dataset.val;if(k==='preset'){Object.assign(p,CV_PRESETS[+val],{preset:+val});}else{p[k]=val;p.preset=-1;}cvLookRefresh();cvFigure();cvMid();return;}if(cmd==='cvSection'){cvSection=b.dataset.section;cvMid();return;}if(cmd==='cvScroll'){const strip=panel.querySelector('[data-cv-strip]');if(strip){const tile=strip.querySelector('.cv2-tile'),w=tile?tile.getBoundingClientRect().width+8:100;strip.scrollBy({left:+b.dataset.dir*w*2,behavior:'smooth'});}return;}if(cmd==='cvRandom'){cvRandomise();return;}if(cmd==='cvLater')return;if(cmd==='toConfirm')return confirmScreen();if(cmd==='backToCircumstances')return circumstances();if(cmd==='backToAppearance'){step=0;return editor();}if(cmd==='blank'||cmd==='reuse'){p={...defaults,...(cmd==='reuse'?slots.find(x=>x.id===b.dataset.id)?.profile||{}:{})};p.children=[...(p.children||[])];if(!Object.hasOwn(W.nations,p.nation))p.nation=defaults.nation;if(cmd==='reuse'){circ={...AMB.circumstance(p.circumstances)};return circumstances();}step=0;return editor();}if(cmd==='previous'){if(screen==='editor')return ambitions();if(step){step--;editor();}else profiles();}});
 // Hold the tunnel photograph after the ident; Enter can open the curtain early.
 let introTimer,revealing=false,splashArmed=false;
 /* The door takes Space, Enter, or a click anywhere on it. The listeners exist only while the
    ident is on screen, so the menu is never answered by a stale handler. */
 function splashKey(e){
   if(screen!=='splash')return;
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   if(e.key!==' '&&e.key!=='Spacebar'&&e.key!=='Enter')return;
   if(e.target?.closest?.('dialog,input,select,textarea'))return;
   e.preventDefault();
   revealMenu();
 }
 function splashClick(e){
   if(screen!=='splash')return;
   /* the utilities and the prompt keep their own behaviour */
   if(e.target.closest?.('button,a,input,select,textarea,label,dialog'))return;
   revealMenu();
 }
 function armSplash(){
   if(splashArmed)return;
   splashArmed=true;
   document.addEventListener('keydown',splashKey,true);
   panel.addEventListener('click',splashClick,true);
 }
 function disarmSplash(){
   if(!splashArmed)return;
   splashArmed=false;
   document.removeEventListener('keydown',splashKey,true);
   panel.removeEventListener('click',splashClick,true);
 }
 function revealMenu(){
   if(screen!=='splash'||revealing)return;
   revealing=true;
   disarmSplash();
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
   <div class="door-press"><button type="button" class="hud-prompt" data-entry="menu" aria-label="Press to start"><span class="hud-key" aria-hidden="true">Space</span><span class="hud-prompt-label">Press to start</span><span class="hud-hint" aria-hidden="true">or click anywhere</span></button></div>
   <footer class="door-meta"><span>Offline edition</span><span>Season 2026-27</span><span>One world, one match engine</span></footer>
  </div>`);
  armSplash();
  introTimer=setTimeout(revealMenu,9500);
 }
 splash();
}
g.TLCareerEntry={open,portrait,ageLook,expressionOf};})(window);
