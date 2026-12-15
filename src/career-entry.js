/* One career, six ambitions. This desk never simulates a different world. */
(function(g){'use strict';
const W=g.TLManagerLife,{esc,art,icon}=g.TLClubUI,AMB=g.TLAmbitions;
const steps=['Personal','Appearance'];
const JOURNEY=['Starting ambition','Create manager','Starting circumstances','Confirm and start'];
const defaults={name:'',age:28,gender:'Male',expression:'Steady',nation:W.atlas.countries[0].name,job:'Unemployed',marital:'Single',children:[],skin:'Brown',face:'Oval',hair:'Short crop',beard:'None',height:174,build:'Medium',attire:'Track jacket',accessory:'None',faceId:'',temperament:'steady',pressManner:'open',family:null};
const kit={Blazer:'#364361','Training top':'#347c77','Track jacket':'#16494e'};
const marks={Unemployed:'search','Former footballer':'ball','Former international':'star','Corporate official':'case','Community coach':'cone',Single:'star',Married:'heart'};
/* The record says "unemployed" because that is what a licence form says. A man between jobs reads
   it as what it is in football language, in the same register as the rest of the list. */
const jobLabel=j=>j==='Unemployed'?'Between clubs':j;
const field=(key,title,value,attrs)=>`<label>${title}<input name="${key}" value="${esc(value)}" ${attrs}></label>`;
const button=(cmd,text,extra='')=>`<button type="button" data-entry="${cmd}" ${extra}>${text}</button>`;
/* The Touchline mark, straight from the in-game header sprite. */
function mark(size,cls=''){return `<span class="entry-mark ${cls}" style="width:${size}px;height:${size}px;border-radius:${Math.round(size*.24)}px"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#tl-i-mark"/></svg></span>`;}
/* The manager, drawn as a shaded bust: skin lights and shadows, real eyelids,
   hair with volume, a jacket with lapels and the club pin. */
/* The manager is photographed, not drawn. Ten portraits were shot in the same studio, on the
   same light, and framed the same way, so a face is a real face at any size the game shows it. */
function portrait(p,bust,opts){
 const bank=g.TLManagerFaces,face=bank&&bank.of(p);
 if(!face)return '';
 /* The square a face owns in its own portrait (frames.json, cut with the crop). Every face is
    cut so the head sits in the same place, so a thumbnail frames every man and woman alike. */
 const frame=face.frame||[40,18,340];
 /* A thumbnail is a window on the head, not a crop of it: a 3:4 window the shape of every tile,
    sized from how much of the photograph the head fills, so ten faces at 40px still look like ten
    people rather than ten foreheads. */
 let view='0 0 420 560';
 if(bust==='head'){
  const headPx=(Number(face.head)||0.56)*560;
  const h=Math.min(560,Math.max(300,headPx/0.62)),w=h*0.75;
  const cx=frame[0]+frame[2]/2,cy=frame[1]+frame[2]/2;
  const x=Math.max(0,Math.min(420-w,cx-w/2)),y=Math.max(0,Math.min(560-h,cy-h/2));
  view=`${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`;
 }
 /* A photograph, not a cut-out. The frame fills its box edge to edge - no fade, no vignette, no
    soft mask - so the man reads the way he does on the contact sheet. Where the create screen puts
    him is the screen's business, not the portrait's. */
 return `<svg class="tl-face" viewBox="${view}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Manager portrait"><image href="${face.src}" width="420" height="560" preserveAspectRatio="xMidYMid slice"/></svg>`;
}
/* Portraits are cut to the same head size where the source allowed it; m4 and m5 were shot tighter
   and cannot give the room back, so the screen shows every face at one size by scaling the card. */
function faceScale(p){
 const bank=g.TLManagerFaces,face=bank&&bank.of(p);
 const head=Number(face&&face.head)||0.56;
 return Math.max(0.7,Math.min(1.08,0.56/head));
}
/* Expression and age still describe the man on the form; the portrait is the face itself. */
function expressionOf(p){
 const v=String(p&&p.expression||'').toLowerCase();
 return v==='warm'?'Warm':v==='focused'||v==='stern'?'Focused':v==='dry'||v==='wry'?'Dry':'Steady';
}
function ageLook(p){
 const age=Math.max(18,Math.min(70,Number(p&&p.age)||30));
 const grey=age<32?0:Math.min(1,(age-32)/26);
 const lines=age<30?0:age<40?1:age<50?2:3;
 return {age,grey,lines,temple:grey>0.15};
}
/* Picture tiles: the art carries the choice, the words carry the meaning. */
const tile=(cmd,image,eyebrow,title,line,glyph)=>`<button type="button" class="entry-path" data-entry="${cmd}">${art(image)}<span class="entry-path-copy"><small>${eyebrow}</small><b>${title}</b><span>${line}</span></span><i class="entry-path-mark" aria-hidden="true">${icon(glyph)}</i></button>`;
function visualChoice(key,title,values,p){const swatches=['#f0c4a3','#c18b66','#98603f','#623d30'];
 return `<fieldset class="look-picker"><legend>${title}</legend><div style="--n:${values.length}">${values.map((v,i)=>`<label><input type="radio" name="${key}" value="${esc(v)}" ${p[key]===v?'checked':''}><span class="look-tile">${key==='skin'?`<i class="skin-sample" style="background:${swatches[i]}"></i>`:['face','hair','beard','accessory'].includes(key)?portrait({...p,[key]:v},'head'):icon(marks[v]||'team')}<b>${esc(v)}</b><i class="look-tick">✓</i></span></label>`).join('')}</div></fieldset>`;}
/* Text chips for short lists: no native dropdowns in the studio. */
function chips(key,title,values,p){return `<fieldset class="look-picker look-chips"><legend>${title}</legend><div>${values.map(v=>`<label><input type="radio" name="${key}" value="${esc(v)}" ${p[key]===v?'checked':''}><span class="look-tile"><b>${esc(v)}</b><i class="look-tick">✓</i></span></label>`).join('')}</div></fieldset>`;}
function open({panel,slots,enter,create}){let ambition='own',club='',league='',circ={money:'steady',home:'rented',situation:'modest'},path='found',p={},step=0,screen='',generation=0,preview='',region='',showTimer=0;
 const start=document.getElementById('careerStart');
 /* A reload does not send a player back to the splash. The splash belongs to the career centre;
    every other screen of the flow comes back exactly as it was, on the tab it was already in.
    sessionStorage is the right scope: a reload of this tab resumes, a new tab starts at the door. */
 const flowKey='touchline.entry.flow.v2';
 const flowScreens=['ambitions','clubs','editor','circumstances','confirm','managers','archive','profiles','countries'];
 function flowClear(){try{sessionStorage.removeItem(flowKey)}catch{}}
 function flowWrite(id){
  if(id==='menu'){flowClear();return;}
  if(!flowScreens.includes(id))return;
  try{sessionStorage.setItem(flowKey,JSON.stringify({screen:id,step,ambition,club,league,circ,path,p,cvSection,preview}))}catch{}
 }
 function flowRead(){
  let snap=null;
  try{snap=JSON.parse(sessionStorage.getItem(flowKey)||'null')}catch{}
  if(!snap||!flowScreens.includes(snap.screen))return false;
  if(snap.ambition&&AMB.ambition(snap.ambition))ambition=snap.ambition;
  if(typeof snap.club==='string')club=snap.club;
  if(snap.league)league=snap.league;
  if(snap.circ&&typeof snap.circ==='object')circ={...circ,...snap.circ};
  if(snap.path)path=snap.path;
  if(snap.p&&typeof snap.p==='object'){p={...snap.p};p.children=[...(p.children||[])];}
  step=Number.isInteger(snap.step)?snap.step:0;
  if(snap.cvSection)cvSection=snap.cvSection;
  if(snap.preview)preview=snap.preview;
  const screenAt={ambitions:()=>ambitions(),clubs:()=>clubPick(),editor:()=>editor(),circumstances:()=>circumstances(),confirm:()=>confirmScreen(),managers:()=>managerPicker(),archive:()=>archive(),profiles:()=>profiles(),countries:()=>countries()};
  try{screenAt[snap.screen]();return true}catch{flowClear();return false}
 }
 /* One caption element for the whole flow. It sits outside the painted panel so a panel with
    overflow hidden (every one of them clips its own photograph) cannot swallow it. */
 const tip=document.createElement('div');
 tip.className='entry-tip';tip.id='entryTip';tip.setAttribute('role','tooltip');tip.hidden=true;start.appendChild(tip);
 function tipHost(node){return node&&node.closest?node.closest('[data-tip]'):null;}
 function tipHide(){tip.hidden=true;}
 function tipShow(node){const host=tipHost(node);if(!host||!host.dataset.tip)return tipHide();
  tip.textContent=host.dataset.tip;tip.hidden=false;
  const r=host.getBoundingClientRect(),box=tip.getBoundingClientRect();
  let x=r.left+r.width/2-box.width/2,y=r.top-box.height-9;
  x=Math.max(10,Math.min(window.innerWidth-box.width-10,x));
  /* below the mark when the mark sits low on the screen, above it otherwise, and never off screen */
  if(y<10||r.top>window.innerHeight*.55)y=r.bottom+9;
  y=Math.max(10,Math.min(window.innerHeight-box.height-10,y));
  tip.style.left=Math.round(x)+'px';tip.style.top=Math.round(y)+'px';}
 start.addEventListener('mouseover',e=>tipShow(e.target));
 start.addEventListener('mouseout',e=>{const host=tipHost(e.target);if(host&&!host.contains(e.relatedTarget))tipHide();});
 start.addEventListener('focusin',e=>tipShow(e.target));
 start.addEventListener('focusout',tipHide);
 start.addEventListener('click',tipHide);
 start.addEventListener('scroll',tipHide,true);
 /* Typing is the other way a step becomes worth restoring: a name entered here and lost to a
    reload would be a form that forgot the man's name. Writes are debounced, not per keystroke. */
 const flowSoon=()=>setTimeout(()=>flowWrite(screen),0);
 panel.addEventListener('input',flowSoon);
 panel.addEventListener('change',flowSoon);
 const buttons=document.querySelectorAll('[data-fullscreen]');
 function displayState(){for(const b of buttons){b.hidden=!document.fullscreenEnabled;b.textContent=document.fullscreenElement?'Exit full screen':'Full screen';}}
 displayState();document.addEventListener('fullscreenchange',displayState);
 for(const b of buttons)b.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{b.textContent='Use the new tab link ';}};
 function paint(id,kicker,title,body,opts={}){generation++;revealing=false;screen=id;flowWrite(id);start.dataset.entry=id;panel.classList.toggle('is-splash',id==='splash');if(id!=='splash')disarmSplash();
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
 /* A manager can be saved before he has a club. "Save and continue" writes the profile to its own
    little file on this device, so the face and the background survive closing the tab even if the
    player never starts the career. It is not a save slot: a slot is a career on a day. */
 const draftKey='touchline.manager.draft.v2';
 function draftRead(){try{const v=JSON.parse(localStorage.getItem(draftKey)||'[]');return Array.isArray(v)?v.filter(x=>x&&typeof x.name==='string'):[]}catch{return []}}
 const draftId=r=>'draft:'+[r.name,r.nation,r.age,r.job].join('|');
 function draftWrite(list){try{localStorage.setItem(draftKey,JSON.stringify(list.slice(-12)));return true}catch{return false}}
 const draftFind=id=>draftRead().find(r=>draftId(r)===id);
 function draftSave(){const rec={...p,children:[...(p.children||[])],saved:Date.now()},list=draftRead();
  const key=r=>[r.name,r.nation,r.age,r.job].join('|'),at=list.findIndex(r=>key(r)===key(rec));
  if(at>=0)list[at]=rec;else list.push(rec);
  return draftWrite(list);}
 function draftDelete(id){const list=draftRead().filter(r=>draftId(r)!==id);return draftWrite(list);}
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
 /* The money on these screens is the money the career will be played in. Founding a club
    puts the manager in his own country; taking one over puts him in the club's country. */
 function clubNation(){const a=W.atlas;return (a.countries.find(c=>(c.members||[]).some(m=>m.name===club))||{}).name||'';}
 function moneyNation(){return (chosenAmbition().id==='existing'&&clubNation())||p.nation;}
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
const CS_ART={modest:'roads',business:'career',expectations:'trophy',tough:'ground'};
function csDependants(){const kids=p.children.length,partner=p.marital==='Married';
 if(kids&&partner)return `${kids} ${kids===1?'child':'children'}, 1 partner`;
 if(kids)return `${kids} ${kids===1?'child':'children'}`;
 return partner?'1 partner':'None';}
/* The facts are the situation's real numbers, not adjectives: what pays, what is owed, who is
   fed and how much rope the people above you are holding. */
function csSit(){return AMB.effectsOf(circ.situation);}
function csWeekly(eff){const e=eff||csSit();if(e.post)return `Post ${W.money(g.TLFASeason.salary(p.nation,e.post),moneyNation())}/week`;if(e.venture)return 'Stall takings weekly';return 'None yet';}
function csOwed(eff){const e=eff||csSit();return e.debt?W.money(g.TLFASeason.salary(p.nation,e.debt),moneyNation()):'Nothing';}
function csFacts(){
 const e=csSit();
 return `<div>${csIcon('cash',19)}<span>Starting Money</span><b data-cs-money>${W.money(missionMoney(),moneyNation())}</b></div>
 <div>${csIcon('home',19)}<span>Housing</span><b data-cs-home>${esc(AMB.homeLabel(circ))}</b></div>
 <div>${csIcon('case',19)}<span>Weekly Income</span><b data-cs-weekly>${esc(csWeekly(e))}</b></div>
 <div>${csIcon('alert',19)}<span>Arrears</span><b data-cs-owed>${esc(csOwed(e))}</b></div>
 <div>${csIcon('family',19)}<span>Dependants</span><b>${esc(csDependants())}</b></div>
 <div>${csIcon('whistle',19)}<span>Health</span><b>Fit</b></div>
 <div>${csIcon('pulse',19)}<span>Relationship Status</span><b>${esc(p.marital)}</b></div>
 <div>${csIcon('shield',19)}<span>Patience</span><b data-cs-patience>${esc(e.patience)}</b></div>`;
}
/* The card is the choice: a name, a line and a photograph. The numbers it changes are in the
   panel beside it, and the icons that hold something unexplained carry the only captions here. */
function csRows(){
 return AMB.situations.map(s=>{const on=circ.situation===s.id;
  return `<button type="button" class="cs2-opt${on?' is-on':''}" data-entry="csPick" data-id="${s.id}" aria-pressed="${on}">
   <i class="cs2-opt-icon" aria-hidden="true">${csIcon(s.icon,22)}</i>
   <span class="cs2-opt-copy"><b>${esc(s.label)}</b><small>${esc(s.line)}</small></span>
   <span class="cs2-opt-photo" aria-hidden="true">${art(CS_ART[s.id]||'roads')}</span>
   <i class="cs2-radio" aria-hidden="true"></i>
  </button>`;}).join('');
}
/* The road is not a difficulty dial. It decides who holds you to the start you chose: a board
   that appointed you, or the founders and the district that backed you. */
function csRoad(){
 const own=chosenAmbition().id==='own',e=csSit(),hard=e.patience==='High';
 const line=own
  ?(hard?'You found the club, so nobody can sack you for a bad month. The founders and the district expect the start you promised them, and every bill is yours.':'You found the club. There is no board to answer to at the start: the founders, the district and the bills are yours.')
  :(hard?'The board appointed you on the strength of your name. That is the trade: a good squad and a short rope. A bad run costs you the dressing room first.':'The board appointed you. They carry the club, the wage bill and the expectation, and they decide how long you get.');
 return `<h2 class="cs2-panel-head">${csIcon('shield',20)}Your Road <i class="cs2-info" data-tip="${esc(own?'Starting your own club: no board above you, and no salary from one either. The founders and the district judge you instead.':'Taking over an existing club: the board above you sets the expectation and can end the job.')}" tabindex="0" role="img" aria-label="What this road means">${cvIcon('info',14)}</i></h2>
 <div class="cs2-road"><b>${esc(chosenAmbition().label)}</b><small>${esc(line)}</small></div>`;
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
  <div class="cs2-wrow"><span class="cs2-wlabel">Home District <i class="cs2-info" data-tip="The district is the patch of the starting city you and the club belong to: local players, local news and local money." tabindex="0" role="img" aria-label="What the home district is">${cvIcon('info',14)}</i></span><span class="cs2-wctl"><select class="cv2-input" name="csDistrict" aria-label="Home district">${places.map(v=>`<option${p.district===v?' selected':''}>${esc(v)}</option>`).join('')}</select></span></div>
 </div>`;
}
function csManagerCard(){
 const c=W.atlas.countries.find(x=>x.name===p.nation)||W.atlas.countries[0];
 return `<article class="cs2-manager">
  <div class="cs2-mtop"><span class="cs2-mcopy"><b data-cs-name>${esc(p.name)||'Unnamed manager'}</b><small>${g.TLWorldGuide.flag(c)} ${esc(c.name)} <i>|</i> Age ${p.age}</small></span><i class="cs2-mshield" aria-hidden="true">${cvIcon('shield',58)}<em>TL26</em></i></div>
  <div class="cs2-mbegin"><i class="cs2-mico" aria-hidden="true">${csIcon('whistle',22)}</i><span><small>Starting Ambition</small><b>${esc(chosenAmbition().label)}</b></span><button type="button" class="cs2-edit" data-entry="editManager" aria-label="Change the manager" data-tip="Change the manager: name, age, look and background. Everything you already entered is kept.">${cvIcon('pencil',17)}</button></div>
 </article>`;
}
function csFoot(){
 return `<footer class="cv2-foot cs2-foot"><i class="cv2-footico" aria-hidden="true">${cvIcon('info',22)}</i><p>You can still change parts of your circumstances later through your choices, progress and life events.</p><button type="submit" class="cv2-go cs2-go">Continue ${cvIcon('arrow',20)}</button></footer>`;
}
function circumstances(){
 cvSeed();
 if(!circ.situation)circ.situation=AMB.situationFor(circ).id;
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
     <section class="cs2-panel">${csRoad()}</section>
     <section class="cs2-panel cs2-world">${csWorld()}</section>
    </aside>
   </div>
   ${csFoot()}
   <p role="status" class="entry-status"></p>
  </form>
 </div>`,{bare:true,head:false});
 cvScrollHint();
}
function csRefresh(){
 /* The country sets the money, so the manager card (which names it) is redrawn with everything else. */
 const card=panel.querySelector('.cs2-manager');if(card)card.outerHTML=csManagerCard();
 const list=panel.querySelector('.cs2-list');if(list)list.innerHTML=csRows();
 const facts=panel.querySelector('[data-cs-facts]');if(facts)facts.innerHTML=csFacts();
 const world=panel.querySelector('.cs2-world');if(world)world.innerHTML=csWorld();
 /* The road changes with the situation: a privileged start is a different promise to the board. */
 const road=panel.querySelector('.cs2-road');if(road&&road.parentElement)road.parentElement.innerHTML=csRoad();
 const m=panel.querySelector('[data-cs-home]');if(m)m.textContent=AMB.homeLabel(circ);
}
function csMoney(){const node=panel.querySelector('[data-cs-money]');if(node)node.textContent=W.money(missionMoney(),moneyNation());}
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
 const e=AMB.effectsOf(circ.situation);
 const rows=[['cash','Starting Money',W.money(missionMoney(),moneyNation())],['home','Housing',AMB.homeLabel(circ)],['case','Weekly Income',csWeekly(e)],['coins','Arrears',csOwed(e)],['family','Dependants',csDependants()],['pulse','Health','Fit']];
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
function confirmScreen(profileSaved){
 const a=chosenAmbition(),sit=AMB.situationFor(circ),eff=AMB.effectsOf(circ.situation),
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
     <p>Review your choices and start your story in the Touchline world.${profileSaved?' Your manager is saved on this device, so you can come back to him.':''}</p>
    </section>
    <section class="cf2-review" aria-label="Your career so far">
     <article class="cf2-panel cf2-manager">
      <span class="cf2-portrait" aria-hidden="true">${portrait(p,'head')}</span>
      <div class="cf2-mcopy">
       <h2>${cfIcon('person',20)}Your Manager</h2>
       <b data-cf-name>${esc(p.name)||'Unnamed manager'}</b>
       <small>${g.TLWorldGuide.flag(c)}${esc(p.nation)} <i>|</i> Age ${p.age}</small>
       <small class="cf2-sub">${esc(jobLabel(p.job))}</small>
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
       <article class="cf2-panel cf2-terms">
        <div class="cf2-card-photo" aria-hidden="true">${art('floodlights')}</div>
        <h2>${cfIcon('scales',21)}What You Carry</h2>
        <div class="cf2-dlevel">${cfIcon('coins',26)}<b>${esc(eff.label)}</b></div>
        <small>${esc(eff.what)}</small>
        <div class="cf2-chips">${(eff.gives||[]).map(g=>`<i>${esc(g)}</i>`).join('')}</div>
       </article>
      </div>
     </div>
    </section>
   </div>
   ${cfFoot()}
   <p role="status" class="entry-status"></p>
  </form>
 </div>`,{bare:true,head:false});
 cvScrollHint();
}
 async function prepare(v,then){path=v;paint('preparing','World office','Opening the world',`<div class="entry-loading">${mark(76)}<p role="status" class="entry-loading-line"></p><progress max="${Object.keys(W.nations).length}" value="0"></progress><small class="entry-loading-note">Every nation builds its own league table before you arrive.</small></div>`);const version=generation,total=Object.keys(W.nations).length;for(const [i,n] of Object.keys(W.nations).entries()){if(generation!==version)return;panel.querySelector('[role=status]').textContent=`Checking the league table in ${n}`;panel.querySelector('.entry-loading-note').textContent=`${i+1} of ${total} football nations ready`;W.table(n,0);panel.querySelector('progress').value=i+1;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));}(then||profiles)();}
 const face=x=>`<span class="entry-person-face" aria-hidden="true">${portrait(x.profile,'head')}</span>`;
 const person=(x,cmd)=>`<div class="entry-person"><button type="button" class="entry-person-main" data-entry="${cmd}" data-id="${esc(x.id)}">${face(x)}<span class="entry-person-copy"><b>${esc(x.profile.name)}</b><small>${esc(jobLabel(x.profile.job))} · ${esc(x.profile.nation)}</small><small>Day ${x.day} · ${esc(W.date(x.day))}</small></span></button>${button('removeFile','Delete',`class="entry-person-del" data-id="${esc(x.id)}" aria-label="Delete ${esc(x.profile.name)} from this device"`)}</div>`;
 /* A new save should not have to invent a manager. Every manager already on this device can
    be picked up here, mid-flow, and the standing it carries is the one its background earns. */
 function savedManagers(){const seen=new Map();for(const slot of slots){const pr=slot.profile;if(!pr?.name?.trim())continue;const key=[pr.name,pr.nation,pr.age,pr.job].join('|');if(!seen.has(key))seen.set(key,slot);}/* a profile saved without a career is still a manager worth reusing */for(const pr of draftRead()){if(!pr?.name?.trim())continue;const key=[pr.name,pr.nation,pr.age,pr.job].join('|');if(!seen.has(key))seen.set(key,{id:draftId(pr),profile:pr,day:0,draft:true});}return [...seen.values()];}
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
   ${list.length?`<div class="entry-managers" role="radiogroup" aria-label="Saved managers">${list.map(x=>`<div class="entry-manager-row"><button type="button" class="entry-manager" data-entry="useManager" data-id="${esc(x.id)}"><span class="entry-manager-face" aria-hidden="true">${portrait(x.profile,'head')}</span><span class="entry-manager-copy"><b>${esc(x.profile.name)}</b><small>${esc(jobLabel(x.profile.job))} · age ${x.profile.age}</small><small>${esc(x.profile.nation)}${x.draft?' · saved profile':' · career, day '+(x.day||1)}</small></span><i class="entry-manager-go" aria-hidden="true">${icon('go')}</i></button>${x.draft?`<button type="button" class="entry-manager-del" data-entry="deleteProfile" data-id="${esc(x.id)}" aria-label="Delete the saved profile of ${esc(x.profile.name)}">${cvIcon('trash',16)}Delete profile</button>`:''}</div>`).join('')}</div>`:`<div class="entry-blank"><div class="entry-blank-copy"><p class="entry-lead">No manager file on this device yet. Build one on this screen and it will be waiting for every career you start after it.</p><div class="entry-actions">${button('backToEditor','Build a manager','class="entry-cta"')}</div></div><div class="entry-blank-figure" aria-hidden="true">${portrait({...defaults},true)}</div></div>`}
   <p role="status" class="entry-status">${esc(notice)}</p>`,{bare:true,head:false});
 }
 function archive(){const last=g.TLCareerFiles.removed(localStorage);
  paint('archive','Local saves','Career files',`${slots.length?`<div class="entry-persons">${slots.map(x=>person(x,'resume')).join('')}</div>`:`<p class="entry-lead">No local career on this device. Start a new game and it will be saved here.</p>`}${last?`<div class="entry-recover"><small>Recovery slot</small>${button('undoFile',`Restore ${esc(last.profile.name)} · day ${last.day}`,`data-id="${esc(last.id)}"`)}</div>`:''}<div class="entry-actions">${button('menu','Back to career centre')}${button('new','Start a new game')}</div>`);
 }
 function profiles(){
  const drafts=draftRead(),any=slots.length+drafts.length;
  const card=pr=>`<div class="entry-person"><button type="button" class="entry-person-main" data-entry="reuse" data-id="${esc(draftId(pr))}"><span class="entry-person-face" aria-hidden="true">${portrait(pr,'head')}</span><span class="entry-person-copy"><b>${esc(pr.name)}</b><small>${esc(jobLabel(pr.job))} · ${esc(pr.nation)}</small><small>Saved profile · no career yet</small></span></button>${button('deleteProfile','Delete',`class="entry-person-del" data-id="${esc(draftId(pr))}" aria-label="Delete the saved profile of ${esc(pr.name)}"`)}</div>`;
  const create=`<button type="button" class="entry-person-main entry-person-new" data-entry="blank"><span class="entry-person-face entry-person-face--new" aria-hidden="true">${mark(40)}</span><span class="entry-person-copy"><b>${any?'Create another manager':'Create a profile'}</b><small>Manager licence · 2026</small><small>Name, nation, look, background</small></span></button>`;
  paint('profiles','Manager file','Choose a manager',any
   ?`<p class="entry-lead">A new career, a new start. Keep the manager you already built, or draw a new one.${drafts.length?' Saved profiles can be removed here; a career keeps its own copy of its manager.':''}</p><div class="entry-persons">${create}${drafts.map(card).join('')}${slots.map(x=>person(x,'reuse')).join('')}</div><div class="entry-actions">${button('paths','Back to the ambitions')}</div>`
   :`<div class="entry-blank"><div class="entry-blank-copy"><p class="entry-lead">No manager licence on this device yet. Your licence carries your name, home nation, look and background: start new careers with it and it stays with you.</p><button type="button" class="entry-cta" data-entry="blank"><span>Create a profile</span><i aria-hidden="true">${icon('ball')}</i></button><div class="entry-actions">${button('paths','Back to the ambitions')}</div></div><div class="entry-blank-figure" aria-hidden="true">${portrait({...defaults},true)}</div></div>`);
 }
 /* ---- Create manager, drawn to the reference sheet ------------------------ */
const CVI={
 mic:'<rect x="9" y="2.8" width="6" height="10.6" rx="3"/><path d="M6.2 11.4a5.8 5.8 0 0 0 11.6 0M12 17.2V21M8.8 21h6.4"/>',
 case:'<rect x="3" y="7.4" width="18" height="12.6" rx="2.6"/><path d="M9 7.4V6a2.6 2.6 0 0 1 2.6-2.6h.8A2.6 2.6 0 0 1 15 6v1.4M3 12.4h18"/>',
 ball:'<circle cx="12" cy="12" r="8.6"/><path d="M12 7.4l4 2.9-1.5 4.7H9.5L8 10.3Z"/><path d="M12 3.4v4M4.2 9.6l3.8.7M19.8 9.6l-3.8.7M7.7 18.7l1.8-3.7M16.3 18.7l-1.8-3.7"/>',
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
 trash:'<path d="M4.6 6.8h14.8"/><path d="M9.4 6.8V4.9c0-.8.6-1.4 1.4-1.4h2.4c.8 0 1.4.6 1.4 1.4v1.9"/><path d="M6.6 6.8l.9 12.1c.1.9.8 1.6 1.7 1.6h5.6c.9 0 1.6-.7 1.7-1.6l.9-12.1"/><path d="M10.4 10.4v6.4M13.6 10.4v6.4"/>',
 shield:'<path d="M12 3.6 18.8 6v6.1c0 3.9-2.7 6.9-6.8 8.3-4.1-1.4-6.8-4.4-6.8-8.3V6L12 3.6Z"/>',
 check:'<path d="m5.6 12.4 4.1 4.1 8.7-8.9"/>',
 arrow:'<path d="M4.4 12h14.2"/><path d="m13.4 6.4 5.9 5.6-5.9 5.6"/>',
 back:'<path d="M19.6 12H5.4"/><path d="M10.6 6.4 4.7 12l5.9 5.6"/>'};
function cvIcon(name,size){size=size||18;return `<svg class="cv2-ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${CVI[name]||''}</svg>`;}
/* Languages are the world's own. A manager speaks the tongue of the country they came up in,
   and the list offers the five football languages a club will ask about. */
const CV_TONGUES={England:'English',Spain:'Spanish',Italy:'Italian',Germany:'German',France:'French',Netherlands:'Dutch',Portugal:'Portuguese',Turkey:'Turkish',Poland:'Polish',Brazil:'Portuguese',Argentina:'Spanish',Colombia:'Spanish',"United States":'English',Mexico:'Spanish',Japan:'Japanese',"Saudi Arabia":'Arabic',Ghana:'English',Nigeria:'English',Egypt:'Arabic',Kenya:'Swahili'};
const cvTongue=name=>CV_TONGUES[name]||'English';
/* The tongues a dressing room actually speaks, not five invented ones. */
const CV_LANGS=['English','French','Spanish','Portuguese','German','Italian','Dutch','Polish','Turkish','Japanese','Arabic','Twi'];
const CV_MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const CV_JOB_NOTES={Unemployed:'No club. No wage. Between jobs.',
 'Former footballer':'A playing career behind you.',
 'Former international':'A playing career at the top of the game.',
 'Corporate official':'A career outside football.',
 'Community coach':'Coaching on local pitches.'};
let cvSection='personal';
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
 if(p.marital==='Married'&&g.TLCharacters)cvFamily();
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
  ${cvRow('Preferred Language',`<select class="cv2-input" name="lang" aria-label="Preferred language" title="The language your manager works in - it is what a dressing room has to speak back. The game itself is written in English.">${CV_LANGS.map(v=>`<option${p.lang===v?' selected':''}>${v}</option>`).join('')}</select>`)}
  ${cvRow('Nationality',cvNationSelect('nation',p.nation))}
  ${cvRow('<button type="button" class="cv3-link" data-entry="countries">Home Nation</button>',cvNationSelect('homeNation',p.homeNation))}
  ${cvRow('Date of Birth',cvDob())}
  ${cvRow('Place of Birth',`<select class="cv2-input" name="place" aria-label="Place of birth">${cvPlaces(p.nation).map(v=>`<option${p.place===v?' selected':''}>${esc(v)}</option>`).join('')}</select>`)}
  ${cvRow('Gender',cvGender())}
 </div>`;
}
function cvBackground(){
 const jobs=Object.keys(W.careers);
 return `<div class="cv2-panel-head">${cvIcon('book',20)}Background</div>
 <div class="cv2-jobs">${jobs.map(j=>`<label class="cv2-job"><input type="radio" name="job" value="${esc(j)}"${p.job===j?' checked':''}><span><b>${esc(jobLabel(j))}</b><small>${esc(CV_JOB_NOTES[j]||'')}</small></span><i class="cv2-jobtick" aria-hidden="true">${cvIcon('check',15)}</i></label>`).join('')}</div>`;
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
  <div><dt>Language</dt><dd>${esc(p.lang)}</dd></div>
  <div><dt>Reputation</dt><dd>Unknown</dd></div>
 </dl>`;
}
/* A manager is not invented alone. The life file carries the people around him: a spouse if he is
   married, the children he brings with him, and the two parents whose names he grew up with. All of
   them are seeded from his own name, all of them can be renamed, and none of them are photographs -
   the world draws its people with TLCharacters, the same way for everyone. */
const CV_CH=()=>g.TLCharacters;
function cvAvatar(person,extra){const CH=CV_CH();if(!CH)return '';return `<span class="cv3-face">${CH.avatar({...person,...extra})}</span>`;}
function cvMadeName(gender,surname,seed,avoid){const CH=CV_CH();if(!CH)return {full:surname||'Ama'};const n=CH.name({nation:p.nation,gender,surname,seed});return n;}
function cvFamily(){
 const CH=CV_CH();if(!CH)return (p.family||={});
 const f=p.family&&typeof p.family==='object'?p.family:(p.family={});
 const spouseGender=p.gender==='Male'?'Female':'Male';
 if(!f.spouse||!f.spouse.name)f.spouse={name:cvMadeName(spouseGender,'',(p.name||'manager')+':spouse').full,gender:spouseGender,v:0};
 f.spouse.gender=spouseGender;
 const kids=Array.isArray(p.children)?p.children:[];
 f.kids=Array.isArray(f.kids)?f.kids:[];
 f.kids.length=kids.length;
 kids.forEach((g,i)=>{const k=f.kids[i]||(f.kids[i]={name:'',v:0});k.gender=g;k.seed=(p.name||'manager')+':kid'+i;k.v=k.v||0;
  if(!k.name)k.name=cvMadeName(g,cvSurname(),k.seed+':'+k.v,f.kids.filter((x,j)=>j<i).map(x=>x.name)).full;});
 const parent=(key,gender,offset)=>{const q=f[key]||(f[key]={name:'',v:0});q.gender=gender;q.v=q.v||0;
  if(!q.name)q.name=cvMadeName(gender,cvSurname(),(p.name||'manager')+':'+key+':'+q.v).full;return q;};
 parent('mum','Female',27);parent('dad','Male',30);
 return f;
}
function cvSurname(){const CH=CV_CH();return CH?CH.surnameOf(p.name):'';}
function cvLife(){
 const f=cvFamily();
 const married=p.marital==='Married';
 const year=new Date(Date.UTC(2026,6,1)).getUTCFullYear();
 const ageOf=(offset)=>Math.max(18,Math.min(92,p.age+offset));
 const personCard=(key,person,label,note)=>`<article class="cv3-person" data-person="${key}">
   ${cvAvatar({gender:person.gender,name:person.name,age:person.age||ageOf(key==='mum'?-28:key==='dad'?-31:0),seed:(p.name||'manager')+':'+key+':'+(person.v||0),role:label})}
   <div class="cv3-person-copy"><small>${label}</small><input class="cv3-name" name="${key}Name" value="${esc(person.name)}" maxlength="40" autocomplete="off" aria-label="${label} name"><em>${note}</em></div>
   <button type="button" class="cv3-shuffle" data-entry="cvShufflePerson" data-person="${key}" title="Another name and face" aria-label="Another name and face for ${label}">${cvIcon('shuffle',15)}</button>
  </article>`;
 const kidRow=(kid,i)=>`<article class="cv3-kid" data-kid="${i}">
   ${cvAvatar({gender:kid.gender,name:kid.name,age:Math.max(1,Math.min(17,Math.round((p.age-22)/(i+1.4)))),seed:(p.name||'manager')+':kid'+i+':'+(kid.v||0),role:'Child'})}
   <div class="cv3-person-copy"><small>Child ${i+1}</small><input class="cv3-name" name="kidName${i}" value="${esc(kid.name)}" maxlength="40" autocomplete="off" aria-label="Child ${i+1} name">
    <span class="cv3-sex">${['Girl','Boy'].map(v=>`<label><input type="radio" name="child${i}" value="${v}"${kid.gender===v?' checked':''}><b>${v}</b></label>`).join('')}</span></div>
   <button type="button" class="cv3-shuffle" data-entry="cvShufflePerson" data-person="kid${i}" title="Another name and face" aria-label="Another name and face for child ${i+1}">${cvIcon('shuffle',15)}</button>
  </article>`;
 return `<div class="cv2-panel-head">${cvIcon('heart',20)}Life &amp; Interests</div>
 <div class="cv3-life">
  <fieldset class="cv3-choice"><legend>Marital status</legend>
   <div class="cv3-seg">${['Single','Married'].map(v=>`<label class="${p.marital===v?'is-on':''}"><input type="radio" name="marital" value="${v}"${p.marital===v?' checked':''}><b>${v}</b><small>${v==='Single'?'Your own place, your own hours.':'A household to run alongside the club.'}</small></label>`).join('')}</div>
  </fieldset>
  <div class="cv3-household"${married?'':' hidden'}>
   <div class="cv3-roof"><span>Your household</span><small>${esc(cvCountry(p.nation).name)} · ${year}</small></div>
   ${personCard('spouse',{...f.spouse,age:ageOf(-2)},p.gender==='Male'?'Your wife':'Your husband','Married on the form. The household tab keeps the rest.')}
   <div class="cv3-kids">
    <header><span>Children</span><span class="cv3-count"><button type="button" data-entry="cvKidRemove" aria-label="One fewer child"${f.kids.length?'':' disabled'}>−</button><input class="cv3-countnum" type="number" name="count" min="0" max="12" step="1" inputmode="numeric" value="${f.kids.length}" aria-label="Number of children"><button type="button" data-entry="cvKidAdd" aria-label="One more child"${f.kids.length<12?'':' disabled'}>+</button></span></header>
    ${f.kids.length?f.kids.map(kidRow).join(''):'<p class="cv3-empty">No children yet. Add one and the game will name them after you.</p>'}
   </div>
  </div>
  <div class="cv3-parents">
   <div class="cv3-roof"><span>Your family</span><small>Seeded from the name on this file</small></div>
   <div class="cv3-pair">${personCard('mum',f.mum,'Your mother','')}${personCard('dad',f.dad,'Your father','')}</div>
   <p class="cv3-hint">Names and faces are generated from your own name. Change any of them, or shuffle for another. They carry into your household and your inbox.</p>
  </div>
 </div>`;
}
/* Personality used to be a locked tab with nothing behind it: the game only knew a manager's style
   after a dozen press answers. It is now two choices that move the four readings a career opens
   with - and the press room still decides what he becomes after that. */
function cvCharacter(){
 const C=g.TLManagerCharacter;
 if(!C)return `<div class="cv2-panel-head">${cvIcon('head',20)}Personality</div>`;
 const glyph={players:'team',board:'case',media:'trend',steady:'ball',open:'mic',guarded:'shield',straight:'arrow'};
 const chip=(note)=>Object.entries(note).map(([k,v])=>`<i class="cv3-delta ${v>0?'is-up':'is-down'}">${v>0?'+':'−'}${Math.abs(v)} ${({boardTrust:'board',supporterTrust:'supporters',dressingRoom:'dressing room'})[k]}</i>`).join('');
 const quad=C.TEMPERAMENTS.map(x=>`<label class="cv3-quad${p.temperament===x.id?' is-on':''}" data-trait="${x.id}">
   <input type="radio" name="temperament" value="${x.id}"${p.temperament===x.id?' checked':''}>
   <span class="cv3-quad-art" aria-hidden="true">${cvIcon(glyph[x.id]||'team',26)}</span>
   <b>${esc(x.label)}</b><small>${esc(x.line)}</small><span class="cv3-chips">${chip(x.note)}</span>
  </label>`).join('');
 const seg=C.PRESS_MANNER.map(x=>`<label class="cv3-tone${p.pressManner===x.id?' is-on':''}" data-tone="${x.id}">
   <input type="radio" name="pressManner" value="${x.id}"${p.pressManner===x.id?' checked':''}>
   <span class="cv3-tone-art" aria-hidden="true">${cvIcon(glyph[x.id]||'mic',20)}</span>
   <b>${esc(x.label)}</b><small>${esc(x.line)}</small>
  </label>`).join('');
 return `<div class="cv2-panel-head">${cvIcon('head',20)}Personality</div>
 <div class="cv3-character">
  <section class="cv3-act">
   <header><small>01 · The job</small><h3>How you carry it</h3></header>
   <div class="cv3-quads" role="radiogroup" aria-label="Temperament">${quad}</div>
  </section>
  <section class="cv3-act">
   <header><small>02 · The microphone</small><h3>How you take the press</h3></header>
   <div class="cv3-tones" role="radiogroup" aria-label="Press manner">${seg}</div>
  </section>
  <p class="cv3-footnote">${cvIcon('info',14)} Where you start, not where you end. The press room decides what you become.</p>
 </div>`;
}
function cvSectionPanel(){
 if(cvSection==='background')return cvBackground();
 if(cvSection==='profile')return cvProfilePanel();
 if(cvSection==='personality')return cvCharacter();
 if(cvSection==='life')return cvLife();
 return cvPersonal();
}
function cvNav(){
 const items=[['personal','Personal Details','person'],['background','Background','book'],['profile','Manager Profile','chart'],['personality','Personality','head'],['life','Life & Interests','heart']];
 return items.map(([k,label,ic])=>`<button type="button" class="cv2-navbtn" data-entry="cvSection" data-section="${k}" aria-current="${cvSection===k}">${cvIcon(ic,20)}${label}</button>`).join('');
}
function cvFaces(){const bank=g.TLManagerFaces;return bank?bank.list(p.gender):[];}
function cvPickFace(id){p.faceId=id;}
/* Appearance is the face itself: a row of real portraits shot on one light, one of them yours. */
function cvLookPanel(){
 const faces=cvFaces();
 return `<div class="cv2-look-head">${cvIcon('person',20)}Appearance<span class="cv2-look-count">${faces.length} on file</span><button type="button" class="cv2-shuffle" data-entry="cvRandom" title="Another face" aria-label="Another face">${cvIcon('shuffle',16)}</button></div>
 <div class="cv2-faces" role="radiogroup" aria-label="Face">${faces.map(f=>{
  const on=p.faceId===f.id;
  return `<button type="button" class="cv2-face${on?' is-on':''}" data-entry="cvPickFace" data-id="${esc(f.id)}" role="radio" aria-checked="${on}" aria-label="${esc(f.label)}"><span class="cv2-faceimg">${portrait({...p,faceId:f.id},'bust')}</span><i class="cv2-facetick" aria-hidden="true">${cvIcon('check',13)}</i></button>`;
 }).join('')}</div>`;
}
function cvBust(){return `<svg class="cv2-bustsvg" viewBox="0 0 64 78" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="32" cy="24" r="13"/><path d="M8 74c3.6-16 12.4-23 24-23s20.4 7 24 23"/></svg>`;}
function cvSummaryRow(ic,label,value){return `<div class="cv2-row">${cvIcon(ic,20)}<span>${label}</span><b>${esc(value)}</b></div>`;}
function cvSummary(){const c=cvCountry(p.nation);
 return `<h2>Profile Summary</h2>
 <div class="cv2-id"><span class="cv2-bust">${portrait(p,'head')}</span><div class="cv2-idcopy"><b data-cv-name>${esc(p.name)||'Unnamed manager'}</b><small>${g.TLWorldGuide.flag(c)} ${esc(c.name)} <i>|</i> Age <span data-cv-age2>${p.age}</span></small></div><span class="cv2-shield" aria-hidden="true">${cvIcon('shield',64)}<em>TL26</em></span></div>
 <div class="cv2-rows">${cvSummaryRow('cap','Qualification','None (to be earned)')}${cvSummaryRow('star','Past Experience',jobLabel(p.job))}${cvSummaryRow('head','Personality',g.TLManagerCharacter?g.TLManagerCharacter.labelOf(p):'Even-handed')}${cvSummaryRow('team','Starting Status',chosenAmbition().label)}</div>
 <button type="button" class="cv2-reuse" data-entry="loadManager">${cvIcon('person',18)}Load a saved manager</button>`;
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
  <span class="cv2-baracts">${current===1?`<button type="button" class="cv2-load" data-entry="loadManager">${cvIcon('person',18)}Saved managers</button>`:''}<button type="button" class="cv2-back" data-entry="previous">${cvIcon('back',20)}Back</button></span>
 </header>`;
}
/* The file is walked in order, not guessed at: Next moves through Personal Details, Background,
   Manager Profile and Life & Interests, and only then is Continue the way on. */
const CV_FILE=['personal','background','profile','personality','life'];
function cvNextSection(){const i=CV_FILE.indexOf(cvSection);return i>=0&&i<CV_FILE.length-1?CV_FILE[i+1]:null;}
function cvFoot(){
 const next=cvNextSection();
 return `<footer class="cv2-foot">${next?`<button type="button" class="cv2-ghost" data-entry="cvNext">Next ${cvIcon('arrow',20)}</button>`:''}<button type="submit" class="cv2-go">Save and continue ${cvIcon('arrow',20)}</button></footer>`;
}
function editor(){
 cvSeed();
 paint('editor','','',`<div class="cv2">
  <div class="cv2-photo" aria-hidden="true">${art('dressing')}</div>
  <div class="cv2-shade" aria-hidden="true"></div>
  <div class="cv2-figure" style="--k:${faceScale(p).toFixed(3)}" aria-hidden="true">${portrait(p,'bust')}</div>
  <form class="entry-form cv2-form" novalidate>
   ${cvBar(1)}
   <div class="cv2-body">
    <section class="cv2-intro"><h1><span>Create your</span><em>Manager</em></h1><i class="cv2-rule" aria-hidden="true"></i><p>Identity, background and profile.</p></section>
    <section class="cv2-look" aria-label="Appearance">${cvLookPanel()}</section>
    <div class="cv2-mid"><nav class="cv2-nav" aria-label="Manager file">${cvNav()}</nav><section class="cv2-panel" aria-live="polite"><div class="cv2-scroll">${cvSectionPanel()}</div></section><aside class="cv2-summary">${cvSummary()}</aside></div>
   </div>
   ${cvFoot()}
   <p role="status" class="entry-status"></p>
  </form>
 </div>`,{bare:true,head:false});
 cvScrollHint();
}
function cvMid(){
 const mid=panel.querySelector('.cv2-mid');if(!mid)return;
 mid.innerHTML=`<nav class="cv2-nav" aria-label="Manager file">${cvNav()}</nav><section class="cv2-panel" aria-live="polite"><div class="cv2-scroll">${cvSectionPanel()}</div></section><aside class="cv2-summary">${cvSummary()}</aside>`;
 cvScrollHint();
}
/* A section that is taller than the space it has says so, and moves. The panel scrolls anyway, but a
   scrollbar you cannot see is not an affordance; this is a button, so it is one. */
function cvScrollHint(){
 const host=panel.querySelector('.cv2-panel'),box=panel.querySelector('.cv2-scroll');
 if(!host||!box)return;
 host.querySelector('.cv2-more')?.remove();
 const room=()=>box.scrollHeight-box.clientHeight;
 const settle=()=>{if(room()<=8)host.querySelector('.cv2-more')?.remove();};
 if(room()<=8)return;
 const more=document.createElement('button');
 more.type='button';more.className='cv2-more';
 more.innerHTML=`${cvIcon('arrow',13)}<span>More below</span>`;
 more.setAttribute('aria-label','Show the rest of this section');
 more.onclick=()=>{box.scrollBy({top:Math.max(140,Math.round(box.clientHeight*.82)),behavior:'smooth'});setTimeout(settle,460);};
 host.append(more);
 box.addEventListener('scroll',settle,{passive:true});
}
function cvLookRefresh(){const node=panel.querySelector('.cv2-look');if(node)node.innerHTML=cvLookPanel();}
function cvFootRefresh(){const node=panel.querySelector('.cv2-foot');if(node){node.outerHTML=cvFoot();}}
function cvFigure(){const node=panel.querySelector('.cv2-figure');if(!node)return;node.style.setProperty('--k',faceScale(p).toFixed(3));node.innerHTML=portrait(p,'bust');}
function cvChange(n,v){
 if(n==='name'){p.name=v;const t=panel.querySelector('[data-cv-name]');if(t)t.textContent=v||'Unnamed manager';return;}
 if(n==='lang'){p.lang=v;return;}
 if(n==='place'){p.place=v;return;}
 if(n==='nation'){p.nation=v;p.homeNation=v;const places=cvPlaces(v);p.place=places[0]||cvCountry(v).capital;cvMid();return;}
 if(n==='homeNation'){p.homeNation=v;cvMid();return;}
 if(n==='dobD'||n==='dobM'||n==='dobY'){p.dob={...p.dob,[n.slice(3).toLowerCase()]:+v};p.age=cvAge();const a=panel.querySelector('[data-cv-age]'),b=panel.querySelector('[data-cv-age2]');if(a)a.textContent=p.age;if(b)b.textContent=p.age;return;}
 if(n==='count'){cvKidCount(Math.min(12,Math.max(0,Math.floor(+v)||0)),true);return;}
 if(n.startsWith('child')){p.children[+n.slice(5)]=v;cvFamily().kids[+n.slice(5)].gender=v;return;}
 if(['spouseName','mumName','dadName'].includes(n)){cvFamily()[{spouseName:'spouse',mumName:'mum',dadName:'dad'}[n]].name=v;return;}
 if(/^kidName\d+$/.test(n)){const k=cvFamily().kids[+n.slice(7)];if(k)k.name=v;return;}
 p[n]=v;
 if(n==='marital'){if(v==='Single'){p.children=[];}cvMid();return;}
 if(n==='gender'){const bank=g.TLManagerFaces,cur=bank&&bank.byId(p.faceId);if(!cur||cur.gender!==v){const list=bank?bank.list(v):[];p.faceId=list.length?list[0].id:'';}cvLookRefresh();cvFigure();cvMid();return;}
 cvMid();
}
function cvRandomise(){
 const faces=cvFaces().filter(f=>f.id!==p.faceId);
 if(!faces.length)return;
 p.faceId=faces[Math.floor(Math.random()*faces.length)].id;
 cvLookRefresh();cvFigure();cvMid();
}
function cvKidCount(n,typed){
 const f=cvFamily();
 p.children=Array.from({length:n},(_,i)=>p.children[i]||'Girl');
 f.kids.length=n;
 cvMid();
 /* A typed number redraws the family, so the caret is put back where it was: the count stays
    editable instead of being a button with a number printed on it. */
 if(typed){const box=panel.querySelector('.cv3-countnum');if(box){box.focus();try{box.setSelectionRange(String(box.value).length,String(box.value).length);}catch{}}}
}
function cvShufflePerson(who){
 const CH=CV_CH();if(!CH)return;
 const f=cvFamily(),base=p.name||'manager',bump=o=>{o.v=(o.v||0)+1;};
 if(who==='spouse'){bump(f.spouse);f.spouse.name=CH.name({nation:p.nation,gender:f.spouse.gender,seed:base+':spouse:'+f.spouse.v}).full;}
 else if(who==='mum'){bump(f.mum);f.mum.name=CH.name({nation:p.nation,gender:'Female',surname:cvSurname(),seed:base+':mum:'+f.mum.v}).full;}
 else if(who==='dad'){bump(f.dad);f.dad.name=CH.name({nation:p.nation,gender:'Male',surname:cvSurname(),seed:base+':dad:'+f.dad.v}).full;}
 else if(who.startsWith('kid')){const i=+who.slice(3),k=f.kids[i];if(k){bump(k);k.name=CH.name({nation:p.nation,gender:k.gender,surname:cvSurname(),seed:base+':kid'+i+':'+k.v}).full;}}
 cvMid();
}
 function countries(){const atlas=W.atlas,c=atlas.countries.find(x=>x.name===preview)||atlas.countries[0],zone=atlas.continents.find(x=>x.name===region),F=g.TLFASeason,profile=F.profiles[c.name],artKey={'Europe':'club','Africa':'pitch','North America':'world','Asia':'roads','South America':'life'}[region],wage=F.salary(c.name,100),sibs=atlas.countries.filter(n=>n.continent===region),here=Math.max(0,sibs.findIndex(n=>n.name===c.name)),month=new Date(Date.UTC(2026,profile[0]-1,1)).toLocaleString('en-GB',{month:'long',timeZone:'UTC'}),money=F.salary(c.name,W.careers[p.job]||0),text=profile[5]||'',
 // The nation's story types itself out one word at a time: 118 ms a word, a breath at every full stop.
 words=(()=>{let at=200,q=[];for(const line of String(text).match(/[^.!?]+[.!?]*/g)||[text]){const row=line.trim().split(/\s+/).filter(Boolean);if(!row.length)continue;for(const w of row){q.push([w,at]);at+=118;}at+=430;}return q;})(),
 last=words.length?words[words.length-1][1]+520:0,assoc=atlas.majorAssociations[c.name];
 paint('countries','Manager file / World guide','Choose your home country',`<div class="nation-top">${button('backEditor',cvIcon('back',18)+' Back to the file','class="nation-backlink"')}</div><nav class="nation-zones" aria-label="Continent">${atlas.continents.map(z=>button('region',esc(z.name),`data-zone="${esc(z.name)}" aria-pressed="${region===z.name}"`)).join('')}</nav><div class="nation-layout"><nav class="nation-list" aria-label="Countries in ${esc(region)}">${sibs.map(n=>button('inspect',`${g.TLWorldGuide.flag(n)} <b>${esc(n.code)}</b> ${esc(n.name)}`,`data-nation="${esc(n.name)}" aria-pressed="${n.name===c.name}"`)).join('')}<small class="nation-count">${here+1} of ${sibs.length}</small></nav><article class="nation-dossier"><header class="sq-banner">${art(artKey)}<div><small>${esc(c.continent)} · ${esc(c.code)}</small><h2>${esc(c.name)}</h2><span>Capital · ${esc(c.capital)}</span></div></header><section class="guide-note guide-life"><h3>Life in ${esc(c.name)}</h3><p class="nation-story"><span class="hc-sr">${esc(text)}</span><span aria-hidden="true">${words.map(([w,at])=>`<span class="nation-word" style="--at:${at}ms">${esc(w)}</span>`).join(' ')}</span></p><p class="nation-capital" style="--at:${last}ms"><b>About ${esc(c.capital)}:</b> ${esc(F.identity(c.name,c.capital))}</p></section><div class="nation-facts"><section class="guide-note guide-economy"><h3>Pay and prices</h3><dl class="guide-facts"><div><dt>One regular shift</dt><dd>${W.money(wage,c.name)}</dd></div><div><dt>Your starting money (${esc(jobLabel(p.job))})</dt><dd>${W.money(money,c.name)}</dd></div></dl></section><section class="guide-note guide-calendar"><h3>Football calendar</h3><dl class="guide-facts"><div><dt>First weekend</dt><dd>${profile[1]} ${month}</dd></div><div><dt>Cup for this continent</dt><dd>${esc(zone.competition)}</dd></div><div><dt>Clubs</dt><dd>${c.members.length}${assoc?' · FA cap 20':''}</dd></div></dl></section></div></article></div><div class="nation-choose"><div><small>Home nation</small><b>${esc(p.nation)} now${preview!==p.nation?` · ${esc(c.name)} chosen`:''}</b></div><div class="nation-choose-acts">${button('cancelCountry','Keep '+esc(p.nation))}${button('confirmCountry','Make '+esc(c.name)+' my home')}</div></div>`);}
 panel.addEventListener('input',e=>{const n=e.target.name,v=e.target.value;if(!n)return;const status=panel.querySelector('.entry-status');if(status)status.textContent='';if(screen==='editor'){cvChange(n,v);return;}if(n==='count'){cvKidCount(Math.min(12,Math.max(0,Math.floor(+v)||0)));}else if(n.startsWith('child'))p.children[+n.slice(5)]=v;else p[n]=['height','age'].includes(n)?+v:v;
  if(n==='marital'){if(v==='Single')p.children=[];}
  if(screen==='circumstances'){
   if(n==='csNation'){p.nation=v;p.homeNation=v;const places=cvPlaces(v);p.place=places[0]||cvCountry(v).capital;p.startCity=places[0];p.district=places[1]||p.startCity;csRefresh();return;}
   if(n==='csCity'){p.startCity=v;return;}
   if(n==='csDistrict'){p.district=v;return;}
  }
  if(n==='money'||n==='home'){circ[n]=v;const arrival=panel.querySelector('[data-arrival]');if(arrival)arrival.textContent=W.money(missionMoney(),moneyNation());return;}});
 panel.addEventListener('submit',e=>{e.preventDefault();const form=e.target,status=form.querySelector('[role=status]');
  if(screen==='confirm'){try{create({...p,path:chosenAmbition().path,ambition:chosenAmbition().id,takeover:chosenAmbition().id==='existing'?club:null,circumstances:{...circ}});flowClear();}catch(err){status.textContent=err.message;}return;}
  if(screen==='editor'){const name=form.querySelector('[name=name]');p.age=cvAge();
   if(!String(p.name||'').trim()){status.textContent='Give the manager a name.';name.focus();return;}
   if(!(p.age>=18&&p.age<=90)){status.textContent='Enter a date of birth between the ages of 18 and 90.';const y=form.querySelector('[name=dobY]');if(y)y.focus();return;}
   /* The file is written before the screen moves on, so a manager made here is kept even if the
      player closes the tab on the next step. */
   draftSave();
   return circumstances();}
  if(screen==='circumstances'){const saved=draftSave();return confirmScreen(saved);}
  if(step<steps.length-1){step++;editor();}else circumstances();});
 panel.addEventListener('click',async e=>{const b=e.target.closest('[data-entry]');if(!b||b===start){
  /* The Home Nation row is a door: its label is a dashed link, and so is the flag beside the
     dropdown. The dropdown itself still changes the nation. */
  const row=e.target.closest('.cv2-field'),hit=row&&!e.target.closest('select')&&(e.target.closest('.cv3-link')||e.target.closest('.cv2-flabel')||e.target.closest('.guide-flag'));
  if(hit&&row.querySelector('.cv3-link')){preview=p.nation;region=W.atlas.countries.find(c=>c.name===preview).continent;countries();}
  return;}const cmd=b.dataset.entry;if(cmd==='countries'){preview=p.nation;region=W.atlas.countries.find(c=>c.name===preview).continent;countries();return;}if(cmd==='cue'){const host=b.closest('[data-show]');if(host)host.dispatchEvent(new CustomEvent('tl-cue',{detail:b.dataset.cue}));return;}if(cmd==='region'){region=b.dataset.zone;preview=W.atlas.countries.find(c=>c.continent===region).name;countries();return;}if(cmd==='inspect'){preview=b.dataset.nation;countries();panel.querySelector('.nation-screen')?.focus({preventScroll:true});return;}if(cmd==='confirmCountry'||cmd==='cancelCountry'){if(cmd==='confirmCountry')p.nation=preview;editor();return;}if(cmd==='menu'){if(screen==='splash')revealMenu();else menu();return;}if(cmd==='archive')return archive();
if(cmd==='profiles')return profiles();
if(['life','careerDesk','clubDesk'].includes(cmd)){
 const slot=latest();
 if(!slot)return;
 if(cmd==='clubDesk'&&!slot.club)return;
 const page={life:'household',careerDesk:'jobs',clubDesk:'club'}[cmd];
 enter(slot,{view:{page}});
 return;
}if(['removeFile','undoFile'].includes(cmd)){const undo=cmd==='undoFile',id=b.dataset.id,c=undo?g.TLCareerFiles.removed(localStorage):slots.find(x=>x.id===id);if(!c)return;if(await g.TLCareerFiles.confirm(undo?`Return ${c.profile.name}, day ${c.day}, to your local careers?`:`Remove ${c.profile.name}, day ${c.day}, from this device? This replaces the last deleted career in recovery. Cloud saves and other profiles stay untouched.`,undo?'Restore local career':'Delete local career',undo?'Restore career':'Delete career')){try{g.TLCareerFiles[undo?'restore':'remove'](localStorage,id);slots.splice(0,slots.length,...JSON.parse(localStorage.getItem('touchline.careers.v2')));screen==='archive'?archive():(screen==='profiles'?profiles():menu());}catch(err){await g.TLCareerFiles.confirm(err.message,'Career files','Close');}}return;}if(cmd==='resume')return load(b.dataset.id);if(cmd==='new')return ambitions();if(cmd==='ambitions')return ambitions();if(cmd==='paths')return ambitions();if(['found','apply'].includes(cmd))return ambitions(cmd==='found'?'own':'staff');if(cmd==='loadManager')return managerPicker();
if(cmd==='useManager'){const file=savedManagers().find(x=>x.id===b.dataset.id)?.profile;
  if(!file)return managerPicker('That manager is no longer on this device. Pick another, or build a new one.');
  try{p=W.reuseProfile(p,file);cvSection='personal';step=0;editor();}catch(err){managerPicker(err.message);}return;}
 /* A profile can be removed from the device. A career that already started keeps its own copy of
    the manager inside its save, so deleting the profile never touches a career in progress. */
 if(cmd==='deleteProfile'){
  const id=b.dataset.id,pr=draftFind(id);
  if(!pr)return screen==='managers'?managerPicker('That profile was already removed.'):profiles();
  const sure=await g.TLCareerFiles.confirm(`Remove ${pr.name} from this device? Careers that already started keep their own copy of the manager.`,'Delete profile','Delete profile');
  if(!sure)return;
  draftDelete(id);
  return screen==='managers'?managerPicker('Profile removed from this device.'):profiles();
 }
if(cmd==='backToEditor'){return editor();}
if(cmd==='pickAmbition'){const a=AMB.ambition(b.dataset.id);if(!a||a.locked)return;ambition=b.dataset.id;markAmbition(ambition);return;}if(cmd==='pickLeague'){league=b.dataset.nation;club='';clubPaint();return;}if(cmd==='pickClub'){club=b.dataset.club;for(const x of panel.querySelectorAll('[data-entry="pickClub"]')){const on=x.dataset.club===club;x.classList.toggle('is-chosen',on);x.setAttribute('aria-checked',String(on));}const note=panel.querySelector('[data-club-note]');if(note)note.textContent='You will take over '+club+'.';const next=panel.querySelector('[data-entry="takeClub"]');if(next)next.disabled=false;return;}if(cmd==='takeClub')return prepare(chosenAmbition().path,()=>{p={...defaults};p.children=[];step=0;editor();});if(cmd==='chooseAmbition'){if(chosenAmbition().id==='existing')return clubPick();return prepare(chosenAmbition().path,()=>{p={...defaults};p.children=[];step=0;editor();});}
if(cmd==='customStart'){if(chosenAmbition().id==='existing'&&!club)return clubPick();return prepare(chosenAmbition().path);}if(cmd==='csPick'){const s=AMB.situations.find(x=>x.id===b.dataset.id);if(s){circ.situation=s.id;circ.money=s.money;circ.home=s.home;}csRefresh();return;}if(cmd==='editManager'){return editor();}if(cmd==='cvSection'){cvSection=b.dataset.section;cvMid();cvFootRefresh();return;}if(cmd==='cvNext'){const t=cvNextSection();if(t){cvSection=t;cvMid();cvFootRefresh();}return;}if(cmd==='cvRandom'){cvRandomise();return;}if(cmd==='cvShufflePerson'){cvShufflePerson(b.dataset.person);return;}if(cmd==='cvKidAdd'){cvKidCount(Math.min(12,(p.children||[]).length+1));return;}if(cmd==='cvKidRemove'){cvKidCount(Math.max(0,(p.children||[]).length-1));return;}if(cmd==='backEditor'){editor();return;}if(cmd==='cvPickFace'){cvPickFace(b.dataset.id);cvLookRefresh();cvFigure();cvMid();return;}if(cmd==='cvLater')return;if(cmd==='toConfirm')return confirmScreen();if(cmd==='backToCircumstances')return circumstances();if(cmd==='backToAppearance'){step=0;return editor();}if(cmd==='blank'||cmd==='reuse'){const src=cmd==='reuse'?(slots.find(x=>x.id===b.dataset.id)?.profile||draftFind(b.dataset.id)||{}):{};p={...defaults,...src};p.children=[...(p.children||[])];if(!Object.hasOwn(W.nations,p.nation))p.nation=defaults.nation;if(cmd==='reuse'){circ={...AMB.circumstance(p.circumstances)};return circumstances();}step=0;return editor();}/* Back goes to the screen behind this one, not to a menu. The manager file is module state, so
   returning to the editor lands on the same section with every field as it was left. */
 if(cmd==='previous'){
  if(screen==='confirm')return circumstances();
  if(screen==='circumstances')return editor();
  if(screen==='editor')return ambitions();
  if(step){step--;editor();}
  return profiles();
 }});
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
 if(!flowRead())splash();
}
g.TLCareerEntry={open,portrait,ageLook,expressionOf};})(window);
