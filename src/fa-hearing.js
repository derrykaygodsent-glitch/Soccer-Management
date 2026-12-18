(function(g){'use strict';
const D=g.TLData||require('./data'),atlas=g.TLMeridian||require('./meridian'),F=g.TLFASeason||require('./fa-season');
const Studio=()=>g.TLFounderStudio||require('./founder-studio');
const Rules=()=>g.TLFoundingRules||require('./founding-rules'), C=()=>g.TLCurrency||require('./currency');
const money=(s,n)=>C().format(n,s.profile.nation);
function terms(s){const r=Rules().active(s);return r?{...r,minimum:r.fee+r.reserve}:{fee:5000,reserve:20000,minimum:25000};}
function hearing(s){
 const due=s.day+3+(5-(s.day+3)%7+7)%7,c=atlas.countries.find(c=>c.name===s.profile.nation);
 if(!c)return null;
 const i=Math.floor(due/7),town=c.places[i%5].name,other=c.places[(i+1)%5].name;
 return {due,hour:'10:00',ground:terms(s).office ? terms(s).office+' office' : town+' Community Ground',bids:[{name:town+' Juniors',score:54+D.seedFor(s.id+due+'A')%23},{name:other+' Community AFC',score:48+D.seedFor(s.id+due+'B')%18}]};
}
function foundingWindow(s){
 const nation=s.profile.nation,make=entry=>({year:entry.year,open:entry.open-84,close:entry.open-14,leagueOpen:entry.open,entryLock:entry.lock});
 let entry=F.windowInfo(s,nation),window=make(entry);
 const retry=!s.faDecision?.ok&&s.faDecision?.year===entry.year&&s.faRetryYear!==entry.year;
 if(retry)window={...window,close:entry.open-1,retry:true};
 if(s.day>window.close){const previousClose=window.close;entry=F.windowInfo({...s,day:entry.lock+1},nation);window={...make(entry),previousClose,closed:true};}
 else window={...window,closed:false};
 return {...window,active:s.day>=window.open&&s.day<=window.close};
}
function moving(s){return ['review','cleared','booked','travelling'].includes(s.founderTravel?.status);}
function prepare(s,v){
 const r=Rules().active(s);if(!r||s.club||s.draft||moving(s))throw Error('You cannot prepare a founding file here right now.');
 if(s.foundingPapers?.nation===s.profile.nation)throw Error('You already have a founding file here.');
 if(r.papers.some((_,i)=>v?.['paper'+i]!=='yes'))throw Error('Complete all of the local document checks first.');
 s.foundingPapers={nation:s.profile.nation,due:s.day+r.days};
 s.plans.push({kind:'foundingPapers',id:s.profile.nation,due:s.foundingPapers.due});
}
function blockers(s,v,emblems){
 const errors=[],window=foundingWindow(s),r=terms(s),date=g.TLManagerLife.date;
 const review=(g.TLWorkLife||require('./work-life')).workReview(s);if(review)errors.push(review);
 if(s.club)errors.push('You already manage a registered club.');
 if(s.draft)errors.push('Your founding application is already with the FA.');
 if(Object.values(s.formerClubs||{}).some(f=>f.club?.owner))errors.push('Your founding charter already belongs to your original club.');
 if(s.interview||s.plans.some(x=>['decision','application'].includes(x.kind)))errors.push('Finish your open job application or interview first.');
 if(moving(s))errors.push('Cancel or finish your move before filing a club application.');
 if(!window.active)errors.push(window.closed?'Club founding window closed. Applications reopen '+date(window.open)+'.':'Club founding applications open on '+date(window.open)+'.');
 if(r.papers&&s.foundingPapers?.nation!==s.profile.nation)errors.push('Prepare the local founding paperwork first.');
 else if(r.papers&&s.day<s.foundingPapers.due)errors.push('Your founding paperwork will be ready on '+date(s.foundingPapers.due)+'.');
 const name=typeof v?.name==='string'?v.name.normalize('NFC').trim().replace(/\s+/g,' ').slice(0,48):'';
 if(!name)errors.push('Enter a club name.');
 if(name&&[...Object.values(g.TLManagerLife?.nations||{}).flat(),...(s.faRecords||[]).flatMap(r=>r.approved)].some(n=>n.toLowerCase()===name.toLowerCase()))errors.push('That club name is already registered.');
 if(typeof v?.nick!=='string'||!v.nick.trim())errors.push('Enter a nickname.');
 if(v?.studio==='1')errors.push(...Studio().valid(s,v));
 else if(!emblems.includes(v?.emblem))errors.push('Choose a club emblem.');
 if(s.fund<r.minimum)errors.push(`Add ${money(s,r.minimum-s.fund)} to club savings. Personal cash does not count.`);
 return errors;
}
function handbook(s){
 const r=Rules().active(s);if(!r)return '';
 const e=g.TLClubUI.esc, date=g.TLManagerLife.date, file=s.foundingPapers?.nation===s.profile.nation?s.foundingPapers:null;
 return `<section class="founder-travel"><small>LOCAL FOUNDING RULES</small><h3>${e(s.profile.nation)}: club affiliation</h3><p>Apply through ${e(r.office)}. In real football, the normal starting level is ${e(r.league)}. In Touchline, an approved new club can apply for direct entry to ${e(atlas.countries.find(c=>c.name===s.profile.nation).league)}. The new club takes the previous bottom club’s place for one season without increasing the size of the league.</p><ul>${r.papers.map(text=>`<li>${e(text)}</li>`).join('')}</ul>${s.profile.nation==='Netherlands'?'<p>KNVB guidance also describes a multi-team membership threshold. The game represents that work in the founding file and plays only the first team.</p>':''}${file?`<p>${s.day<file.due?'Paperwork ready on '+date(file.due):'Local paperwork complete.'}</p>`:moving(s)?'<p>Finish the move before preparing local paperwork.</p>':`<form data-founder-papers class="founder-checklist">${r.papers.map((text,i)=>`<label><input type="checkbox" name="paper${i}" value="yes" required> Prepare ${e(text[0].toLowerCase()+text.slice(1))}</label>`).join('')}<button class="cc-btn" type="submit">Prepare founding file</button></form><p>Allow ${r.days} in-game days for preparation.</p>`}<p><small>Local entry route is based on published guidance. Fees, dates and processing are game rules. Direct league entry is a game exception.</small></p><p>${r.sources.map((url,i)=>`<a href="${e(url)}" target="_blank" rel="noopener noreferrer">${i?'Additional guidance':'Read source guidance'}</a>`).join(' · ')}</p></section>`;
}
function application(s){
 const W=g.TLManagerLife,e=g.TLClubUI.esc,date=W.date,last=s.faDecision;
 if(s.club)return `<p><b>Registered:</b> ${e(s.club.name)}</p>`;
 if(s.draft){
  const h=s.draft.hearing,due=h?.due??s.plans.find(x=>['founding','licence'].includes(x.kind))?.due;
  return `<section class="fa-receipt"><small>SUBMITTED · AWAITING DECISION</small><h3>${e(s.draft.emblem)} ${e(s.draft.name)}</h3><p>${e(s.draft.nick)} · Founding application fee paid: ${money(s,s.draft.fee??5000)}.</p><p>Hearing: <b>${due!=null?date(due):'Date pending'}${h?.hour?' at '+e(h.hour)+' local time':''}</b>${h?.ground?', '+e(h.ground):''}. Your application remains active if the window closes. Advance the calendar for the decision.</p><button data-life="go" data-v="day">Open calendar</button></section>${s.draft.identity?`<aside class="founder-preview founder-filed" aria-label="Filed club identity">${Studio().preview(s,s.faWorksheet,s.draft)}</aside>`:''}`;
 }
 const r=terms(s),window=foundingWindow(s),v=Studio().values(s,s.faWorksheet),h=s.worldVersion&&hearing(s),rules=handbook(s);
 const receipt=last&&!last.ok?`<p class="fa-receipt"><b>Last decision · ${date(last.day)}:</b> ${e(last.reason)} Your fee was refunded.${window.retry?' You can correct your application and use the extra hearing window before league filing opens.':' You can keep scouting or look for work while you prepare another application.'}</p>`:'';
 const design=Studio().form(s,window.active,blockers(s,v,W.emblems).join(' ')||'Ready to submit.');
 const budget=`<p>Club savings: <b>${money(s,s.fund)}</b> / ${money(s,r.minimum)} required. Filing costs ${money(s,r.fee)}; ${money(s,r.reserve)} must stay with the club.</p>`;
 if(!window.active){
  const timing=window.closed?`The previous founding window closed on ${date(window.previousClose)}. Applications reopen on <b>${date(window.open)}</b> and close on ${date(window.close)}.`:`The next founding window opens on <b>${date(window.open)}</b> and closes on ${date(window.close)}.`;
  return `${receipt}<section class="fa-window-status ${window.closed?'is-closed':'is-upcoming'}"><small>CLUB FOUNDING</small><h3>${window.closed?'Founding window closed':'Applications are not open yet'}</h3><p>${timing}</p><p>This window is separate from year-round licensing applications for existing clubs and from league entry.</p>${budget}${s.faWorksheet?.name?'<p>Your draft details are saved locally, but no application has been submitted and no fee has been charged.</p>':''}</section>${design}${rules}<div class="cp-actions"><button data-life="go" data-v="finance">Review club savings</button><button data-life="go" data-v="scouting">Meet players</button><button data-life="go" data-v="jobs">Find work</button></div>`;
 }
 return `${receipt}<p class="fa-open-window"><b>Club-founding applications are open.</b> Submit by ${date(window.close)}. If filed today, the hearing is on ${date(h?.due??s.day+3)}${h?.hour?' at '+h.hour+' local time':''}. This window is separate from year-round licensing applications for existing clubs and from league entry.</p>${budget}${design}${rules}<button data-life="go" data-v="finance">Open finances</button>`;
}
function entryStatus(s,entry){
 const W=g.TLManagerLife,date=W.date;
 const admitted=s.entries?.[entry.year];
 if(admitted?.name===s.club.name)return `Admitted for ${entry.year}/${entry.year+1}.${admitted.replaces?' '+g.TLClubUI.esc(admitted.replaces)+' sits out this league season.':''}`;
 const squad=W.pool.filter(p=>s.roster.includes(p.id)),ready=Rules().ready(s,squad);
 const status=`${squad.length} players available. ${Rules().requirement(s)}`;
 if(F.renews(s,s.profile.nation,entry.year))return `Your place renews if your squad passes the check on ${date(entry.lock)}. ${ready?'Your squad meets the requirement.':status}`;
 if(s.entryFiled?.year===entry.year&&s.entryFiled.name===s.club.name)return `Submitted ${date(s.entryFiled.day)}. Final squad check on ${date(entry.lock)}. ${ready?'Your squad meets the requirement.':status}`;
 if(s.day<entry.open)return `Applications open ${date(entry.open)}. ${status}`;
 return `${ready?'Your squad meets the requirement.':status+' You can file early and complete your squad by the deadline.'} ${s.day<entry.lock||ready?'<button class="cc-btn" data-life="fileEntry">File league entry</button>':''}`;
}
function render(s){
 if(!s.club?.owner)return '';
 const W=g.TLManagerLife,e=g.TLClubUI.esc,n=s.profile.nation,entry=F.windowInfo(s,n),year=(g.TLTurnover||require('./season-turnover')).season(s.day);
 const last=s.faRecords?.at(-1),rotation=F.sittingOut(s,n,year),outside=F.outsideLeague(s,n),current=s.entries?.[year];
 const changes=current?.name===s.club.name&&current.replaces?`<p>${e(current.replaces)} sits out this league season.</p>`:'';
 const help=rotation||outside?`<section class="fa-receipt"><h3>${rotation?'Your club sits out this season':'League entry was not confirmed'}</h3><p>Keep your club and recruit for the next intake. You can play friendlies outside the league as soon as you have a starting eleven.</p><div class="cp-actions"><button data-life="go" data-v="scouting">Recruit players</button><button data-life="go" data-v="fixtures">Arrange friendlies</button></div></section>`:'';
 return `<article class="org-agenda"><small>LEAGUE ENTRY</small><h3>${e(F.leagueName(s,n,entry.year))}</h3>${F.expansion(s,n,entry.year)?'<p><b>Last-place rotation</b> · The approved club takes the previous bottom club’s place. The league stays the same size.</p>':''}${last?`<p>Founding applications approved on ${W.date(last.day)}: ${last.approved.map(e).join(', ')}.</p>`:''}${changes}${help}<p>File from ${W.date(entry.open)} to ${W.date(entry.lock)}. Opening round: ${W.date(entry.opening)}. ${Rules().requirement(s)}</p><p>${entryStatus(s,entry)}</p></article>`;
}
const api={hearing,foundingWindow,render,application,blockers,prepare,terms,moving};g.TLFAHearing=api;
if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
