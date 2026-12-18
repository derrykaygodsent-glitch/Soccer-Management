/* Founder relocation is separate from a return scouting trip or a job appointment. Costs and
   processing dates are simulation estimates. We do not infer citizenship or visa eligibility
   from the manager's birthplace, residence or name. */
(function(g){'use strict';
const atlas=()=>g.TLMeridian||require('./meridian'), rules=()=>g.TLFoundingRules||require('./founding-rules'), currency=()=>g.TLCurrency||require('./currency');
const hubs={England:[51.5,-.1,'Europe/London'],Ghana:[5.6,-.2,'Africa/Accra'],France:[48.9,2.4,'Europe/Paris'],Germany:[52.5,13.4,'Europe/Berlin'],Spain:[40.4,-3.7,'Europe/Madrid'],Italy:[41.9,12.5,'Europe/Rome'],Netherlands:[52.4,4.9,'Europe/Amsterdam'],Portugal:[38.7,-9.1,'Europe/Lisbon'],Poland:[52.2,21,'Europe/Warsaw'],Turkey:[40,32.9,'Europe/Istanbul'],Brazil:[-15.8,-47.9,'America/Sao_Paulo'],Argentina:[-34.6,-58.4,'America/Argentina/Buenos_Aires'],Colombia:[4.7,-74.1,'America/Bogota'],Mexico:[19.4,-99.1,'America/Mexico_City'],'United States':[38.9,-77,'America/New_York'],Japan:[35.7,139.7,'Asia/Tokyo'],'Saudi Arabia':[24.7,46.7,'Asia/Riyadh'],Nigeria:[9.1,7.5,'Africa/Lagos'],Egypt:[30,31.2,'Africa/Cairo'],Kenya:[-1.3,36.8,'Africa/Nairobi']};
const epoch=Date.UTC(2026,6,1),dayMs=86400000;
const dayOf=ms=>Math.floor((ms-epoch)/dayMs);
const local=(ms,n)=>new Intl.DateTimeFormat('en-GB',{timeZone:hubs[n][2],dateStyle:'medium',timeStyle:'short'}).format(ms);
const dayText=(d)=>new Intl.DateTimeFormat('en-GB',{timeZone:'UTC',dateStyle:'medium'}).format(epoch+d*dayMs);
const city=n=>atlas().byName[n]?.capital||atlas().countries.find(c=>c.name===n)?.capital;
const foreign=(s,n)=>Object.hasOwn(hubs,n)&&n!==s.profile.nation;
function quote(s,to){
 if(!foreign(s,to)||!Object.hasOwn(hubs,s.profile.nation))return null;
 const from=s.profile.nation, [a,b]=hubs[from],[c,d]=hubs[to],rad=Math.PI/180;
 const arc=Math.sin((a-c)*rad/2)**2+Math.cos(a*rad)*Math.cos(c*rad)*Math.sin((b-d)*rad/2)**2;
 const distance=Math.round(12742*Math.asin(Math.sqrt(Math.min(1,arc))));
 const F=g.TLFASeason||require('./fa-season'),movingHome=to===s.profile.homeNation;
 const paperwork=movingHome?30:distance>5500?185:95;
 const delay=movingHome?3:distance>5500?24:14;
 const travellers=s.profile.marital==='Married'?2+(s.profile.children?.length||0):1;
 const flight=Math.round((110+distance*.082)*travellers), lodging=F.salary(to,210+60*(travellers-1)), transfer=F.salary(to,45+12*(travellers-1));
 return {from,to,distance,travellers,paperwork,delay,flight,lodging,transfer,total:paperwork+flight+lodging+transfer,hours:Math.max(2,Math.ceil(distance/750)+1)};
}
function blocker(s){
 if(!s.worldVersion||s.profile.path!=='found'||s.legacy?.exit)return 'Available to active careers on the club founding path.';
 if(s.club||s.draft||s.staffPost||s.founded||Object.values(s.formerClubs||{}).some(f=>f.club?.owner))return 'Relocation is available before you register or take charge of a club.';
 if(s.interview||s.trip||s.plans.some(p=>['application','decision','reply'].includes(p.kind)))return 'Finish your current football commitments first.';
 if(s.familyLife?.owned||s.familyLife?.building!=null)return 'Settle your locally owned home or building project before relocating.';
 return '';
}
function note(s,text){s.mail.unshift({day:s.day,from:'Travel desk',topic:'career',text});}
const money=(n,c)=>currency().format(n,c);
function act(s,cmd,v){
 const t=s.founderTravel;
 if(cmd==='founderTravelCancel'){
  if(!t||!['review','cleared'].includes(t.status))throw Error('Only an unbooked application can be cancelled.');
  s.plans=s.plans.filter(p=>p.kind!=='founderClearance');delete s.founderTravel;
  note(s,'Relocation cancelled. The paperwork fee is not refunded.');return;
 }
 const issue=blocker(s);if(issue)throw Error(issue);
 if(cmd==='founderTravelApply'){
  if(t&&!['arrived'].includes(t.status))throw Error('Cancel or finish your current relocation first.');
  const q=quote(s,v?.to);
  if(!q||v.passport!=='yes'||v.permission!=='yes'||v.address!=='yes')throw Error('Choose a destination and complete the travel document checklist.');
  if(s.cash<q.paperwork)throw Error('The travel paperwork fee must come from your personal wallet.');
  s.cash-=q.paperwork;s.founderTravel={...q,status:'review',review:s.day+q.delay};
  s.plans.push({kind:'founderClearance',id:q.to,due:s.founderTravel.review});
  note(s,'Your simulated relocation documents for '+q.to+' are under review until '+dayText(s.founderTravel.review)+'.');
 }else if(cmd==='founderTravelBook'){
  if(t?.status!=='cleared')throw Error('Wait for the travel desk to clear your paperwork.');
  const cost=t.total-t.paperwork;if(s.cash<cost)throw Error('You cannot cover the fare, transfers and first week of accommodation from your wallet.');
  // Morning departure in UTC; display each endpoint in its own local time.
  t.depart=epoch+(s.day+3)*dayMs+10*3600000;t.land=t.depart+t.hours*3600000;
  t.status='booked';s.cash-=cost;
  s.plans.push({kind:'founderDepart',id:t.to,due:dayOf(t.depart)},{kind:'founderArrive',id:t.to,due:dayOf(t.land)});
  note(s,`Booked from ${city(t.from)} on ${local(t.depart,t.from)} local time. Arrival in ${city(t.to)}: ${local(t.land,t.to)} local time.`);
 }
}
function settle(s,event){
 const t=s.founderTravel;if(!t||event.id!==t.to)return;
 if(event.kind==='founderClearance'&&t.status==='review'){t.status='cleared';note(s,'Your simulated permission is ready. Book your trip from Club founding when you can afford it.');}
 if(event.kind==='founderDepart'&&t.status==='booked'){t.status='travelling';note(s,'Checked in, cleared passport control and departed for '+city(t.to)+'.');}
 if(event.kind==='founderArrive'&&t.status==='travelling'){
  t.status='arrived';const p=s.profile,town=city(t.to);
  p.homeNation??=t.from;p.nation=t.to;p.place=town;p.startCity=town;p.district=town;
  s.lastPost={nation:t.to,club:null,day:s.day};
  delete s.faWorksheet;delete s.foundingPapers;delete s.faDecision;
  const d=s.districtLife;if(d){d.place='home';d.hour=8;d.energy=Math.min(d.energy??85,45);d.trust=0;d.contacts=[];d.done=[];d.streak=0;delete d.street;}
  if(s.assetPortfolio){delete s.assetPortfolio.residence;delete s.assetPortfolio.vehicle;}
  if(s.civilianWork){delete s.civilianWork.post;delete s.civilianWork.application;}
  if(s.familyLife){s.familyLife.home='studio';s.plans=s.plans.filter(p=>p.kind!=='homeRent');s.plans.push({kind:'homeRent',id:'studio',due:s.day+7});}
  if(s.enterprise?.post||s.enterprise?.stall){(s.formerLocalWork||=[]).push({nation:t.from,day:s.day,post:s.enterprise.post,stall:s.enterprise.stall});delete s.enterprise.post;delete s.enterprise.stall;note(s,'Your old local post and stall, if held, have closed. The income does not transfer to your new home.');}
  currency().set(t.to);
  note(s,`Arrived in ${town}, ${t.to}. Your first week of accommodation is paid. Your home country has not changed. Open Club founding to prepare the local application.`);
 }
}
function routeOptions(s){return Object.keys(rules().rules).filter(n=>foreign(s,n)).sort();}
function render(s,selected){
 const e=g.TLClubUI.esc,t=s.founderTravel,problem=blocker(s),choices=routeOptions(s);
 if(t&&t.status!=='arrived'){
  const q=t,to=city(t.to),remaining=t.total-t.paperwork;
  return `<section class="founder-travel"><h3>Move to ${e(to)}, ${e(t.to)}</h3>${t.status==='review'?`<p>Paperwork is under review until ${dayText(t.review)}. You can earn and save while you wait.</p>`:t.status==='cleared'?`<p>Paperwork cleared. Fare ${money(t.flight,t.from)}, local transfers ${money(t.transfer,t.from)} and seven nights ${money(t.lodging,t.from)}.</p><p>Personal wallet: ${money(s.cash,t.from)}. Left to pay: ${money(remaining,t.from)} (${money(remaining,t.to)}).</p><button class="cc-btn" data-life="founderTravelBook"${problem||s.cash<remaining?' disabled':''}>Book travel</button>${problem?`<p>${e(problem)}</p>`:''}`:`<p>Check-in: ${e(city(t.from))}, ${local(t.depart-7200000,t.from)} local time.</p><p>Departure: ${e(city(t.from))}, ${local(t.depart,t.from)} local time.</p><p>Arrival: ${e(to)}, ${local(t.land,t.to)} local time.</p><p>Check in, clear passport control, collect your luggage and reach your accommodation. Advance the calendar for arrival.</p>`} ${['review','cleared'].includes(q.status)?'<button data-life="founderTravelCancel">Cancel application</button>':''} <button data-life="go" data-v="day">Open calendar</button></section>`;
 }
 if(problem)return s.profile.path==='found'&&!s.club?`<section class="founder-travel"><h3>Found a club abroad</h3><p>${e(problem)}</p></section>`:'';
 const to=choices.includes(selected)?selected:'',q=quote(s,to),r=q&&rules().terms(to);
 return `<section class="founder-travel"><h3>Found a club abroad</h3>${t?`<p>You moved from ${e(city(t.from))} to ${e(city(t.to))} on ${local(t.land,t.to)} local time.</p>`:''}<p>Move your household and apply to start a club in another country. This is a permanent move, not a scouting trip. Any local paid post or kit stall closes when you arrive.</p><label for="founder-destination">Destination</label><select id="founder-destination" data-founder-destination><option value="">Choose a country</option>${choices.map(n=>`<option${n===to?' selected':''}>${e(n)}</option>`).join('')}</select>${q?`<h4>${e(city(to))}, ${e(to)}</h4><p>First competition: ${e(r.league)}. Apply through ${e(r.office)} after arrival.</p><p>Estimated paperwork decision: ${dayText(s.day+q.delay)} if filed today. Estimated travel: ${q.hours+3} hours, including check-in and arrival formalities. Travellers: ${q.travellers}.</p><dl class="founder-costs"><dt>Paperwork</dt><dd>${money(q.paperwork,q.from)}</dd><dt>One-way fare</dt><dd>${money(q.flight,q.from)}</dd><dt>Local transfers</dt><dd>${money(q.transfer,q.from)}</dd><dt>Accommodation for seven nights</dt><dd>${money(q.lodging,q.from)}</dd><dt>Total from your personal wallet</dt><dd>${money(q.total,q.from)} (${money(q.total,to)})</dd></dl><form class="founder-checklist" data-founder-travel><input type="hidden" name="to" value="${e(to)}"><label><input type="checkbox" name="passport" value="yes" required> Valid passports or travel documents for everyone travelling</label><label><input type="checkbox" name="permission" value="yes" required> Request permission to live and work as a founder, not visitor permission</label><label><input type="checkbox" name="address" value="yes" required> Prepare proof of funds, address and supporting documents</label><button type="submit" class="cc-btn">File travel paperwork for ${money(q.paperwork,q.from)}</button></form><p><small>Simulated permissions, prices and dates. No real bookings or visa advice. Transit and destination rules depend on citizenship and itinerary.</small></p>`:''}</section>`;
}
const api={quote,act,settle,render,local,blocker};g.TLFounderTravel=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
