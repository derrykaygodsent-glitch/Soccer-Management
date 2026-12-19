/* National-association licensing and disciplinary decisions. Cases are evidenced, appealable and charged only to club funds. */
(function(g){'use strict';
const F=g.TLFASeason||require('./fa-season'), E=g.TLEstate||require('./club-estate');
const LICENSE_FEE=1500, APPEAL_DAYS=14, FINE_DAYS=28;
const money=n=>(g.TLCurrency||require('./currency')).format(Math.max(0,Math.round(n)));
function nation(s){return s.profile?.nation||Object.keys(F.profiles).find(n=>F.clubs(s,n,Math.floor(s.day/365)+2026).includes(s.club?.name))||'National FA';}
function current(s){return !!s.licence&&s.licence.club===s.club?.name&&s.licence.validUntil>s.day;}
function licenceEvidence(s){const venue=E.venue(s), arrears=s.club?.governance?.arrears||0;return {club:s.club?.name||null,ground:venue?.name||null,groundUntil:venue?.until||null,clubFunds:s.fund||0,groundArrears:arrears,governance:s.club?.board?`${s.club.board} charter identified`:'No club governance record'};}
function blockers(s,ev=licenceEvidence(s)){const out=[];if(!s.club)out.push('A registered club is required.');if(!ev.ground)out.push('Show a current ground lease or club-owned ground.');if(ev.groundUntil&&ev.groundUntil<=s.day+180)out.push('Extend ground access for at least six months.');if(ev.groundArrears>0)out.push('Clear ground-maintenance arrears from club funds.');if(ev.clubFunds<LICENSE_FEE)out.push(`Keep at least ${money(LICENSE_FEE)} in club funds for the application fee.`);if(!ev.governance||ev.governance==='No club governance record')out.push('File a club governance record with the association.');return out;}
function apply(s){if(!s.worldVersion||!s.club)throw Error('Only an existing domestic club can apply for a National FA licence.');if(current(s))throw Error('The club licence is current until '+g.TLManagerLife.date(s.licence.validUntil)+'.');if(s.licenceApplication?.status==='pending')throw Error('A licensing application is already under review.');if(s.fund<LICENSE_FEE)throw Error(`The ${money(LICENSE_FEE)} licensing fee must come from club funds.`);const evidence=licenceEvidence(s);s.fund-=LICENSE_FEE;(g.TLBooks||require('./club-books')).spend(s,'bills',LICENSE_FEE);const record={id:`licence:${s.club.name}:${s.day}`,club:s.club.name,nation:nation(s),filed:s.day,decisionDay:s.day+7,status:'pending',fee:LICENSE_FEE,evidence};s.licenceApplication=record;(s.plans||=[]).push({kind:'licenceDecision',id:record.id,due:record.decisionDay});s.mail.unshift({day:s.day,from:'National FA licensing manager',text:`Year-round club licence application received from ${record.club}. Decision due ${g.TLManagerLife.date(record.decisionDay)}. This is separate from founding registration and league entry.`});return record;}
function decide(s){const a=s.licenceApplication;if(!a||a.status!=='pending'||a.decisionDay>s.day)return false;const issues=blockers({...s,fund:s.fund+a.fee},a.evidence);a.status=issues.length?'refused':'approved';a.decided=s.day;a.reasons=issues;if(!issues.length){s.licence={club:a.club,nation:a.nation,issued:s.day,validUntil:s.day+365,application:a.id};}else{a.appealUntil=s.day+APPEAL_DAYS;s.fund+=a.fee;(g.TLBooks||require('./club-books')).income(s,'grants',a.fee);s.mail.unshift({day:s.day,from:'National FA licensing manager',text:`Written licensing decision: ${a.club} refused. ${issues.join(' ')} The filing fee has been returned. Appeal to the independent National FA appeals panel by ${g.TLManagerLife.date(a.appealUntil)}.`});return true;}s.mail.unshift({day:s.day,from:'National FA licensing manager',text:`Written licensing decision: ${a.club} granted a club licence through ${g.TLManagerLife.date(s.licence.validUntil)}. This decision does not enter the club in a league.`});return true;}
function appeal(s,id,grounds){const a=s.licenceApplication,c=(s.faCases||[]).find(x=>x.id===id);if(!grounds?.trim()||grounds.trim().length<12)throw Error('Give specific grounds and supporting facts (at least 12 characters).');if(a?.id===id){if(a.club!==s.club?.name||a.status!=='refused'||s.day>a.appealUntil)throw Error('This licensing decision is not within its appeal period.');a.appeal={filed:s.day,grounds:grounds.trim(),status:'pending',decisionDay:s.day+5};(s.plans||[]).push({kind:'licenceAppealDecision',id,due:s.day+5});s.mail.unshift({day:s.day,from:'Independent National FA appeals panel',text:`Appeal received for ${a.club}. The panel will review the written decision and filed evidence by ${g.TLManagerLife.date(s.day+5)}.`});return;}if(!c||c.club!==s.club?.name||c.status!=='fined'||s.day>c.appealUntil||c.appeal)throw Error('This disciplinary decision is not appealable now.');c.appeal={filed:s.day,grounds:grounds.trim(),status:'pending',decisionDay:s.day+5};(s.plans||[]).push({kind:'faAppealDecision',id,due:s.day+5});s.mail.unshift({day:s.day,from:'Independent National FA appeals panel',text:`Appeal received in case ${c.reference}. Collection is paused pending an independent review due ${g.TLManagerLife.date(s.day+5)}.`});}
function review(s,id){const a=s.licenceApplication?.id===id?s.licenceApplication:null,c=(s.faCases||[]).find(x=>x.id===id),p=a||c;if(!p?.appeal||p.appeal.status!=='pending'||p.appeal.decisionDay>s.day)return false;let outcome='upheld';if(a){const currentEvidence=licenceEvidence(s),remaining=blockers(s,currentEvidence);if(!remaining.length)outcome='overturned';p.appeal.reviewEvidence=currentEvidence;}else if(c){const facts=c.evidenceFacts||{},recordMismatch=facts.club!==c.club||facts.player!==c.player||facts.fixture!==c.fixture||facts.event!=='Direct red card for serious foul play';if(recordMismatch)outcome='overturned';else{const prior=(s.faCases||[]).some(x=>x!==c&&x.club===c.club&&x.kind===c.kind&&x.day<c.day&&x.status!=='overturned');if(!prior&&/first offence|proportionate|mitigating|minor/i.test(p.appeal.grounds))outcome='reduced';}}p.appeal.status=outcome;p.appeal.decided=s.day;p.appeal.reason=outcome==='upheld'?'The panel found the filed grounds insufficient to displace the recorded evidence.':outcome==='reduced'?'The verified record shows no prior serious-foul case; the panel reduced the sanction for a first offence.':'The panel found the decision was not supported by the verified record, or the licensing criteria are now met.';if(a&&outcome==='overturned'){a.status='approved';s.licence={club:a.club,nation:a.nation,issued:s.day,validUntil:s.day+365,application:a.id};}if(c){if(outcome==='overturned'){c.status='overturned';c.fine=0;}else if(outcome==='reduced'){c.fine=Math.floor(c.fine/2);c.status='fined';}else c.status='fined';c.appealUntil=s.day;}s.mail.unshift({day:s.day,from:'Independent National FA appeals panel',text:`Appeal ${outcome} in ${a?'licensing application':'case '+c.reference}. ${p.appeal.reason}${c&&outcome==='reduced'?' Revised fine: '+money(c.fine)+'.':''}`});return true;}
function pay(s,id){const c=(s.faCases||[]).find(x=>x.id===id);if(!c||c.club!==s.club?.name||c.status!=='fined'||c.paid||c.appeal?.status==='pending')throw Error('This fine is not currently payable.');if(s.fund<c.fine)throw Error(`Insufficient club funds. ${money(c.fine)} is due; the manager’s personal wallet cannot be used.`);s.fund-=c.fine;(g.TLBooks||require('./club-books')).spend(s,'bills',c.fine);c.paid=s.day;c.status='paid';s.mail.unshift({day:s.day,from:'Club accounts',text:`Disciplinary fine ${c.reference} paid from club funds: ${money(c.fine)}.`});}
function futureLeagueFixtures(s,club,n,count,after=s.day){const Y=g.TLTurnover||require('./season-turnover'),year=Y.season(after),out=[];for(let y=year;y<=year+2&&out.length<count;y++){const clubs=F.clubs(s,n,y);for(const f of F.fixtures(s,n,y)){if(f.day<=after||![clubs[f.a],clubs[f.b]].includes(club))continue;out.push({key:f.key,day:f.day,competition:'League'});}}return out.sort((a,b)=>a.day-b.day||a.key.localeCompare(b.key)).slice(0,count);}
function suspended(s,playerId,club,key){if(!s)return false;return (s.disciplineBans||[]).some(b=>b.playerId===playerId&&b.club===club&&b.fixtureKeys?.some(f=>f.key===key));}
function suspendedPlayers(s,club,key){return (s.disciplineBans||[]).filter(b=>b.club===club&&b.fixtureKeys?.some(f=>f.key===key)).map(b=>b.player);}
function recordMatch(s,f,m){if(!s.worldVersion||f.friendly||f.national||!m?.events)return;if(f.scope&&!F.profiles[f.scope])return;if(f.n&&!F.profiles[f.n])return;const year=(g.TLTurnover||require('./season-turnover')).season(s.day);for(const ev of m.events){if(ev.type!=='red'||!ev.player)continue;const club=m.teams[ev.team]?.club?.name;if(!club||club!==s.club?.name)continue;const country=Object.keys(F.profiles).find(n=>F.clubs(s,n,year).includes(club))||f.n||nation(s),id=`dismissal:${f.key}:${ev.player.id}`,count=ev.reason==='serious foul'?3:1;if(!(s.disciplineBans||=[]).some(b=>b.id===id)){const fixtureKeys=futureLeagueFixtures(s,club,country,count);if(fixtureKeys.length)s.disciplineBans.unshift({id,club,nation:country,playerId:ev.player.id,player:ev.player.name,reason:ev.reason||'dismissal',sourceMatch:f.key,created:s.day,matches:fixtureKeys.length,fixtureKeys});}if(ev.reason!=='serious foul')continue;const caseId=`match:${f.key}:${ev.player.id}`;if((s.faCases||[]).some(c=>c.id===caseId))continue;const fine=F.rate(s,country,1200),c={id:caseId,reference:'FA-'+String(s.day).padStart(4,'0')+'-'+String((s.faCases||[]).length+1).padStart(3,'0'),club,nation:country,authority:'National FA disciplinary committee',kind:'Serious-foul dismissal',status:'fined',day:s.day,player:ev.player.name,fixture:`${f.team} v ${f.host}`,evidenceFacts:{event:'Direct red card for serious foul play',player:ev.player.name,club,fixture:`${f.team} v ${f.host}`,matchKey:f.key,eventIndex:ev.index??null},fine,appealUntil:s.day+APPEAL_DAYS,due:s.day+FINE_DAYS,paid:null,suspensionMatches:count};(s.faCases||=[]).unshift(c);s.mail.unshift({day:s.day,from:c.authority,text:`Written notice ${c.reference}: ${club} is fined ${money(fine)} following ${ev.player.name}’s serious-foul dismissal in ${c.fixture}. Evidence: the recorded match dismissal. Appeal with specific grounds by ${g.TLManagerLife.date(c.appealUntil)}; payment is due ${g.TLManagerLife.date(c.due)}. The player is also suspended for ${count} future league fixture${count===1?'':'s'}. Any fine is payable only from club funds.`});}}
function morning(s){let changed=decide(s);for(const p of s.plans||[]){if(p.kind==='licenceAppealDecision'&&review(s,p.id))changed=true;if(p.kind==='faAppealDecision'&&review(s,p.id))changed=true;}return changed;}

/* ---- the governance hub: one rail, one deadline list, three views ---- */
let tab='licence';
function set(v){if(['licence','applications','discipline'].includes(v))tab=v;}
function dateOf(n){return g.TLManagerLife.date(n);}
function rel(n){return n===0?'Today':n<0?`${-n} day${-n===1?'':'s'} overdue`:`In ${n} day${n===1?'':'s'}`;}
const hearing=()=>g.TLFAHearing||require('./fa-hearing');
function prep(s){const esc=g.TLClubUI.esc;const lic=s.licenceApplication?.club===s.club?.name?s.licenceApplication:null,active=current(s),ev=lic?.evidence||licenceEvidence(s),issues=blockers(s,lic?.evidence||ev),cases=(s.faCases||[]).filter(c=>c.club===s.club?.name),bans=(s.disciplineBans||[]).filter(b=>b.club===s.club?.name&&b.fixtureKeys?.some(f=>f.day>=s.day));return {esc,lic,active,ev,issues,cases,bans};}
const season=()=>(g.TLTurnover||require('./season-turnover')).season;

/* The dependency rail: founding, licence, league entry, each with the state and the
   date that state turns on. */
function rail(s){
 const e=g.TLClubUI.esc,date=dateOf,H=hearing(),steps=[];
 let f;
 if(s.club?.owner)f={state:'Complete',tone:'done',note:'Your club’s charter is on file.',go:'create',goLabel:'Open the founding desk'};
 else if(s.draft)f={state:'In review',tone:'now',note:`Hearing ${date(s.draft.hearing?.due??s.day)}`,go:'create',goLabel:'Open the founding desk'};
 else if(s.club)f={state:'Complete',tone:'done',note:'Existing club · the charter is on file.'};
 else{const win=H.foundingWindow(s);
  if(s.foundingPapers?.nation===s.profile.nation&&s.day<s.foundingPapers.due)f={state:'Paperwork',tone:'now',note:`Ready ${date(s.foundingPapers.due)}`,go:'create',goLabel:'Open the founding desk'};
  else if(win.active)f={state:'Window open',tone:'now',note:`File by ${date(win.close)}`,go:'create',goLabel:'Open the founding desk'};
  else f={state:win.closed?'Closed':'Not started',tone:'idle',note:`Opens ${date(win.open)}`,go:'create',goLabel:'Open the founding desk'};}
 steps.push({name:'Founding registration',...f});
 let l;
 const a=s.licenceApplication?.club===s.club?.name?s.licenceApplication:null;
 if(!s.club)l={state:'No club',tone:'idle',note:'Available with a registered club.'};
 else if(current(s))l={state:'Held',tone:'done',note:`Valid to ${date(s.licence.validUntil)}`};
 else if(a?.status==='pending')l={state:'In review',tone:'now',note:`Decision ${date(a.decisionDay)}`};
 else if(a?.status==='refused'&&a.appeal?.status==='pending')l={state:'Appeal in review',tone:'now',note:`Panel answers ${date(a.appeal.decisionDay)}`};
 else if(a?.status==='refused'&&s.day<=a.appealUntil)l={state:'Refused',tone:'stop',note:`Appeal by ${date(a.appealUntil)}`};
 else l={state:'Not held',tone:'idle',note:'Year-round application available.'};
 steps.push({name:'Club licence',...l});
 let le;
 if(!s.club)le={state:'Waiting',tone:'idle',note:'After founding and licence.'};
 else if(!s.club.owner)le={state:'Held',tone:'done',note:'Your club holds its place.'};
 else{const year=season()(s.day),entry=F.windowInfo(s,s.profile.nation),admitted=s.entries?.[year];
  if(admitted?.name===s.club.name)le={state:'Admitted',tone:'done',note:`Season ${year}/${year+1}`};
  else if(s.entryFiled?.year===year&&s.entryFiled.name===s.club.name)le={state:'Filed',tone:'now',note:`Squad check ${date(entry.lock)}`};
  else if(s.day<entry.open)le={state:'Not filed',tone:'idle',note:`Opens ${date(entry.open)}`};
  else le={state:'Window open',tone:'now',note:`Locks ${date(entry.lock)}`};}
 steps.push({name:'League entry',...le});
 return `<ol class="gov-rail" data-gov-rail aria-label="The association chain">${steps.map((x,i)=>`<li class="gov-step" data-tone="${x.tone}"><small>STEP ${i+1}</small><b>${e(x.name)}</b><span class="gov-state">${e(x.state)}</span><p>${e(x.note)}</p>${x.go?`<button type="button" data-life="go" data-v="${x.go}">${e(x.goLabel)}</button>`:''}</li>`).join('')}</ol>`;
}

/* Every date that can stop the manager, collected from the records themselves and the
   governance plans, sorted by day. This list is the Phase 7 gate. */
const PLAN_TITLES={founding:'FA founding review',foundingPapers:'Founding paperwork ready',licence:'Association review',licenceDecision:'Licence decision',licenceAppealDecision:'Licence appeal decision',faAppealDecision:'Appeal decision',foundersMeeting:'Founders’ meeting',mandate:'Board progress review',stadiumLease:'Ground lease ends',stadiumWorks:'Ground works complete'};
const PLAN_GOS={founding:'create',foundingPapers:'create',licence:'create',licenceDecision:'faOffice',licenceAppealDecision:'faOffice',faAppealDecision:'faOffice',foundersMeeting:'club',mandate:'vision',stadiumLease:'vision',stadiumWorks:'vision'};
function deadlines(s){
 const out=[],seen=new Set();
 const push=(day,family,title,go)=>{if(!Number.isFinite(day))return;if(seen.has(family))return;seen.add(family);out.push({day,title,go});};
 const H=hearing();
 if(!s.club&&!s.draft){const win=H.foundingWindow(s);push(win.active?win.close:win.open,'foundingWindow',win.active?'Founding window closes':'Founding window opens','create');}
 if(s.draft&&!(s.plans||[]).some(p=>p.kind==='founding'))push(s.draft.hearing?.due,'founding','FA founding review','create');
 const a=s.licenceApplication?.club===s.club?.name?s.licenceApplication:null;
 if(a?.status==='pending')push(a.decisionDay,'licenceDecision:'+String(a.id),'Licence decision','faOffice');
 if(a?.status==='refused'&&!a.appeal&&s.day<=a.appealUntil)push(a.appealUntil,'licenceAppeal:'+String(a.id),'Licence appeal window closes','faOffice');
 if(a?.appeal?.status==='pending')push(a.appeal.decisionDay,'licenceAppealDecision:'+String(a.id),'Licence appeal decision','faOffice');
 if(current(s)&&s.licence.validUntil-s.day<=90)push(s.licence.validUntil,'licenceRenewal','Licence renewal','faOffice');
 for(const c of s.faCases||[])if(c.club===s.club?.name){
  if(c.status==='fined'&&!c.paid){
   push(c.due,'fine:'+c.reference,`Fine due · ${c.reference}`,'faOffice');
   if(!c.appeal&&s.day<=c.appealUntil)push(c.appealUntil,'fineAppeal:'+c.reference,`Fine appeal window · ${c.reference}`,'faOffice');}
  if(c.appeal?.status==='pending')push(c.appeal.decisionDay,'faAppealDecision:'+String(c.id),`Appeal decision · ${c.reference}`,'faOffice');}
 if(s.club?.owner){const year=season()(s.day),entry=F.windowInfo(s,s.profile.nation);
  if(!s.entries?.[year]&&s.day<=entry.lock){push(entry.open,'entryOpen','League entry opens','create');push(entry.lock,'entryLock','League entry locks','create');}}
 for(const p of s.plans||[])if(PLAN_TITLES[p.kind])push(p.due,p.kind+':'+String(p.id??''),PLAN_TITLES[p.kind],PLAN_GOS[p.kind]);
 return out.sort((x,y)=>x.day-y.day||x.title.localeCompare(y.title));
}
function deadlineList(s){
 const e=g.TLClubUI.esc,rows=deadlines(s);
 return `<section class="gov-deadlines" aria-label="Governance deadlines"><header><small>DEADLINES</small><b>${rows.length?`${rows.length} date${rows.length===1?'':'s'} on the file`:'Nothing waiting'}</b></header>${rows.length?`<ol>${rows.map(r=>`<li${r.day<s.day?' class="is-late"':''}><time datetime="${g.TLManagerLife.iso(r.day)}">${e(dateOf(r.day))}</time><span><b>${e(r.title)}</b><small>${e(rel(r.day-s.day))}</small></span><button type="button" data-life="go" data-v="${r.go}">Open</button></li>`).join('')}</ol>`:'<p class="gov-quiet">No governance deadline is waiting.</p>'}</section>`;
}
function tabs(){const e=g.TLClubUI.esc;return `<nav class="gov-tabs" aria-label="Governance views">${[['licence','Licence'],['applications','Applications & appeals'],['discipline','Discipline']].map(([k,label])=>`<button type="button" data-fa-tab="${k}" aria-pressed="${tab===k}">${e(label)}</button>`).join('')}</nav>`;}

function licenceView(s){
 const {esc,lic,active,ev,issues}=prep(s);
 if(!s.club)return '<p>National FA services are available to registered clubs.</p>';
 let tail='';
 if(lic?.status==='refused')tail+=`<p>Decision ${g.TLManagerLife.date(lic.decided)}: ${esc((lic.reasons||[]).join(' '))} Fee returned. Appeal deadline: ${g.TLManagerLife.date(lic.appealUntil)}.</p>${s.day<=lic.appealUntil?'<button type="button" class="cc-btn" data-fa-tab="applications">File the appeal</button>':''}`;
 if(lic?.appeal?.status==='pending')tail+=`<p>Independent appeal in review · decision due ${g.TLManagerLife.date(lic.appeal.decisionDay)}.</p>`;
 return licMain(s,{esc,lic,active,ev,issues})+tail+'</article>';
}

function applicationsView(s){
 const {esc,lic}=prep(s),e=esc,H=hearing(),date=g.TLManagerLife.date;
 let out='';
 if(s.club)out+=`<article class="org-agenda"><small>FOUNDING REGISTRATION</small><h3>${e(s.club.name)}</h3><p>${s.club.owner?'Your club’s charter is on file.':'Existing club · the founding record sits with the association.'}</p></article>`;
 else if(s.draft){const h=s.draft.hearing;out+=`<article class="org-agenda"><small>SUBMITTED · AWAITING DECISION</small><h3>${e(s.draft.emblem||'')} ${e(s.draft.name)}</h3><p>${e(s.draft.nick||'')} · filing fee paid.</p><p>Hearing: <b>${h?.due!=null?date(h.due):'Date pending'}</b>${h?.hour?' at '+e(h.hour)+' local time':''}. Advance the calendar for the decision.</p><button type="button" data-life="go" data-v="day">Open calendar</button></article>`;}
 else{const win=H.foundingWindow(s);out+=`<article class="org-agenda"><small>FOUNDING REGISTRATION</small><h3>${win.active?'Founding window open':win.closed?'Founding window closed':'Applications not open'}</h3><p>${win.active?`File by ${date(win.close)}.`:win.closed?`Applications reopen ${date(win.open)}.`:`Applications open ${date(win.open)} and close ${date(win.close)}.`}</p>${s.foundingPapers?.nation===s.profile.nation?`<p>${s.day<s.foundingPapers.due?`Local paperwork ready ${date(s.foundingPapers.due)}.`:'Local paperwork complete.'}</p>`:''}<button type="button" class="tl-primary" data-tl-action="primary" data-life="go" data-v="create">Open the founding desk</button></article>`;}
 if(lic)out+=`<article class="org-agenda"><small>NATIONAL FA　 /　 APPEALS</small><h3>Licence decisions and appeals</h3>`+appeals(s,{esc,lic})+`</article>`;
 else out+=`<article class="org-agenda"><small>NATIONAL FA　 /　 APPEALS</small><h3>Licence decisions and appeals</h3><p>No licence application is on file.</p></article>`;
 if(s.club?.owner&&s.worldVersion)out+=H.render(s);
 return out;
}
function disciplineView(s){
 const p=prep(s);
 if(!s.club)return '<p>National FA services are available to registered clubs.</p>';
 return disc(s,p);
}
function render(s){
 const body=tab==='applications'?applicationsView(s):tab==='discipline'?disciplineView(s):licenceView(s);
 return rail(s)+deadlineList(s)+tabs()+body;
}

const licMain=(s,p)=>`<article class="org-agenda"><small>NATIONAL FA　 /　 CLUB LICENSING</small><h3>${p.active?'Current licence':'Year-round licence application'}</h3>${p.active?`<p>${p.esc(s.club.name)} · valid through ${g.TLManagerLife.date(s.licence.validUntil)}. Renewal applications are available independently of the founding window.</p>`:p.lic?.status==='pending'?`<p>Filed ${g.TLManagerLife.date(p.lic.filed)} · decision due ${g.TLManagerLife.date(p.lic.decisionDay)}. Fee ${money(p.lic.fee)} paid from club funds.</p>`:`<p>Apply at any time for an existing club. Evidence checked: ground access, governance record, maintenance arrears and fee reserve. This is not a founding application or league-entry form.</p><p>Ground: ${p.esc(p.ev.ground||'none on file')} · club funds: ${money(s.fund)} · ${p.issues.length?p.esc(p.issues.join(' ')):'Evidence currently meets the checklist.'}</p>${s.worldVersion?'<button class="cc-btn" data-fa-action="licence" data-tl-action="danger" data-tl-preflight>Submit year-round application · '+(g.TLCurrency||require('./currency')).format(1500)+'</button>':'<p>Year-round licensing is available in a Meridian career.</p>'}`}`;
const appeals=(s,p)=>`${p.lic?.status==='refused'?`<p>Decision ${g.TLManagerLife.date(p.lic.decided)}: ${p.esc((p.lic.reasons||[]).join(' '))} Fee returned. Appeal deadline: ${g.TLManagerLife.date(p.lic.appealUntil)}.</p>${s.day<=p.lic.appealUntil?`<form data-fa-appeal="${p.esc(p.lic.id)}"><label>Appeal grounds and evidence<textarea name="grounds" minlength="12" required></textarea></label><button class="cc-btn" data-tl-action="danger" data-tl-preflight>File independent appeal</button></form>`:''}`:''}${p.lic?.appeal?.status==='pending'?`<p>Independent appeal in review · decision due ${g.TLManagerLife.date(p.lic.appeal.decisionDay)}.</p>`:''}`;
const disc=(s,p)=>`<article class="org-agenda"><small>NATIONAL FA　 /　 DISCIPLINARY COMMITTEE & INDEPENDENT APPEALS PANEL</small><h3>Charges, fines & appeals</h3><p>Domestic serious-foul dismissals are reviewed from the official match event record. The National FA issues written notice; only an independent panel hears appeals. A fine is paid from club funds, never the manager’s wallet. FIFA is not this domestic appeal body.</p>${p.bans.length?`<h4>Upcoming league suspensions</h4>${p.bans.map(b=>`<p>${p.esc(b.player)} · ${p.esc(b.reason||'dismissal')} · ${b.fixtureKeys.filter(f=>f.day>=s.day).length} league fixture${b.fixtureKeys.filter(f=>f.day>=s.day).length===1?'':'s'} remaining: ${b.fixtureKeys.filter(f=>f.day>=s.day).map(f=>g.TLManagerLife.date(f.day)).join(', ')}.</p>`).join('')}`:''}${p.cases.length?p.cases.map(c=>`<section class="fa-case"><b>${p.esc(c.reference)} · ${p.esc(c.kind)} · ${p.esc(c.club)}</b><p>${p.esc(c.authority)} · ${g.TLManagerLife.date(c.day)} · ${p.esc(c.fixture)} · ${p.esc(c.player)}</p><p>Evidence: ${p.esc(c.evidenceFacts?.event||'Match event record')}. Fine ${money(c.fine)} · ${c.paid?`paid ${g.TLManagerLife.date(c.paid)}`:c.status==='overturned'?'overturned':`due ${g.TLManagerLife.date(c.due)}`} · ${p.esc(c.status)}.</p>${c.appeal?.status==='pending'?`<p>Independent appeal pending until ${g.TLManagerLife.date(c.appeal.decisionDay)}. Fine collection paused.</p>`:c.status==='fined'&&!c.paid&&c.club===s.club.name?`${s.day<=c.appealUntil?`<form data-fa-appeal="${p.esc(c.id)}"><label>Appeal grounds and evidence<textarea name="grounds" minlength="12" required></textarea></label><button class="cc-btn" data-tl-action="danger" data-tl-preflight>Appeal by ${g.TLManagerLife.date(c.appealUntil)}</button></form>`:''}<button class="cc-btn" data-fa-pay="${p.esc(c.id)}" data-tl-action="danger" data-tl-preflight>Pay ${money(c.fine)} from club funds</button>`:''}</section>`).join(''):'<p>No chargeable domestic misconduct p.cases on record. Friendly matches and non-serious cautions do not create fines.</p>'}</article>`;

const api={LICENSE_FEE,APPEAL_DAYS,licenceEvidence,blockers,current,apply,decide,appeal,review,pay,futureLeagueFixtures,suspended,suspendedPlayers,recordMatch,morning,render,rail,deadlines,set,tab:()=>tab};g.TLFAOffice=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
