/* Career-local work relationships. Rolls are keyed to the save and person, never to reloads. */
(function(g){'use strict';
const D=g.TLData||require('./data'),F=g.TLFASeason||require('./fa-season');
const district=()=>g.TLDistrictLife||require('./district-life'), circle=()=>g.TLDistrictCircle||require('./district-circle'), house=()=>g.TLHousehold||require('./household');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=s=>s.workLife||{people:[],recent:[],outcomes:[]}, get=s=>s.workLife||=read(s);
const peopleByPlace={market:['Market trader','Stock supervisor','Local shop owner'],cafe:['Café supervisor','Neighbourhood regular','Events organiser'],office:['Office coordinator','Local accountant','Administrator'],ground:['Ground steward','Community coach','Facilities volunteer']};
const first={Male:['Sena','Elias','Kofi','Mateo','Ayo','Hugo','Samir','Kenji'],Female:['Nia','Maya','Ama','Inés','Leila','Hana','Imani','Nora']};
const last=['Bell','Marin','Mensah','Varela','Okoro','Novak','Ito','Rivas'];
const roll=(s,key)=>D.seedFor(`${s.id}:work:${key}`);
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const date=d=>g.TLManagerLife.date(d),money=(s,n)=>(g.TLCurrency||require('./currency')).format(n,s.profile.nation);
const away=s=>s.trip||['booked','travelling'].includes(s.founderTravel?.status);
const shiftTrust=j=>['community','services'].includes(j.sector)?2:1;
function note(s,text,from){const b=get(s);b.outcomes.unshift({day:s.day,text});b.outcomes.length=Math.min(18,b.outcomes.length);if(from)(s.mail||=[]).unshift({day:s.day,from,text,topic:'work'});}
function shift(s,{title,place,trust=0,cash,energy,hours,risky=false,applyTrust=false}){
 const b=get(s),d=s.districtLife, id='work-'+D.seedFor(s.profile.nation+':'+(risky?'courier':place));
 if(applyTrust){const before=d.trust;d.trust=clamp(d.trust+trust,-30,30);trust=d.trust-before;}
 let p=b.people.find(p=>p.id===id),fresh=!p;
 if(!p){
  const n=roll(s,id), gender=s.profile.gender==='Female'?'Male':'Female';
  p={id,nation:s.profile.nation,place,gender,name:first[gender][n%8]+' '+last[(n>>>8)%8],age:clamp((s.profile.age||30)+(n%11)-5,18,80),ready:3+(n%3),work:risky?'Courier dispatcher':peopleByPlace[place][n%3],risky,rapport:0,metDay:s.day};b.people.unshift(p);
 }
 if(p.lastShift!==s.day){p.rapport=Math.min(6,p.rapport+1);p.lastShift=s.day;}
 b.recent.unshift({day:s.day,title,hours,energy,trust,cash,nation:s.profile.nation,contact:p.id});b.recent.length=Math.min(35,b.recent.length);
 if(fresh){note(s,`You met ${p.name}, ${p.work.toLowerCase()}, at work. In My Work you can decide whether to follow up.`);s.activity+=` · Met ${p.name}`;}
}
function conditions(s,p){const b=read(s),h=house().read(s);return {
 local:p.nation===s.profile.nation&&!away(s)&&!s.legacy?.exit,
 introduction:p.connected&&p.rapport>=2&&!p.lead&&!p.risky,
 pitch:p.connected&&p.rapport>=2&&!p.lead&&!p.risky&&!b.communityGrant&&!b.offer&&(!s.club||s.club.owner)&&!s.draft,
 deal:p.connected&&!p.lead&&p.risky&&!b.deal&&!b.offer,
 personal:p.connected&&!p.risky&&!p.personal&&!h.partner&&!h.scene
};}
function act(s,cmd,v){
 const b=get(s),[choice,id]=String(v).split('|');
 if(cmd==='workDeal'){
  const offer=b.offer, deal=b.deal;
  if(choice==='repay'){
   if(!deal||!['active','defaulted'].includes(deal.status))throw Error('There is no outstanding advance.');
   if(s.cash<deal.owed)throw Error('Your personal wallet cannot cover this repayment.');
   s.cash-=deal.owed;deal.status='repaid';note(s,s.activity=`You repaid ${deal.name} from your personal wallet. The arrangement is closed.`,deal.name);return;
  }
  if(!offer||offer.id!==id||s.day>offer.until)throw Error('This offer is no longer available.');
  if(choice==='decline'){delete b.offer;note(s,s.activity=`You turned down ${offer.name}’s offer. No money changed hands.`);return;}
  if(choice!=='accept'||s.legacy?.exit||away(s)||offer.nation!==s.profile.nation||s.club&&!s.club.owner||s.draft)throw Error('This offer is for your local founding project or founder-owned club.');
  delete b.offer;s.fund+=offer.amount;
  if(offer.risky){b.deal={...offer,owed:Math.ceil(offer.amount*1.35),due:s.day+21,status:'active'};districtTrust(s,-2);note(s,s.activity=`${offer.name} put money into club savings. You owe a personal repayment in 21 days.`,offer.name);}
  else{b.communityGrant=true;note(s,s.activity=`${offer.name}’s community pledge went into club savings. There is no repayment.`,offer.name);}
  return;
 }
 const p=b.people.find(p=>p.id===id);
 if(!p)throw Error('That work contact is not in your notebook.');
 const c=conditions(s,p);
 if(!c.local)throw Error('Follow up with contacts in your current district.');
 if(choice==='connect'&&!p.connected){
  p.connected=true;circle().exchange(s,p,district().places[p.place][0],'Met at work');note(s,s.activity=`You exchanged contact details with ${p.name}.`);return;
 }
 if(choice==='personal'&&c.personal){
  p.personal=true;
  if(roll(s,p.id+':interest')%4===0){note(s,s.activity=`${p.name} would rather keep things professional. You respected that.`);return;}
  house().workAcquaintance(s,p,district().places[p.place][0]);note(s,s.activity);return;
 }
 if((choice==='intro'&&(c.introduction||c.deal))||(choice==='pitch'&&c.pitch)){
  if(b.pending)throw Error('Wait for your current work introduction first.');
  p.lead='pending';b.pending={id:p.id,choice,due:s.day+1+roll(s,p.id+':reply')%3};
  note(s,s.activity=`${p.name} will ask around. You should hear back in a few days.`);return;
 }
 throw Error('That conversation is not available.');
}
function districtTrust(s,delta){const d=s.districtLife||=district().state(s);d.trust=clamp(d.trust+delta,-30,30);}
function morning(s){
 if(!s.workLife)return;
 const b=get(s),q=b.pending;
 if(b.offer&&s.day>b.offer.until){note(s,`${b.offer.name}’s offer expired without a commitment.`);delete b.offer;}
 if(q&&s.day>=q.due){
  delete b.pending;const p=b.people.find(p=>p.id===q.id);
  if(p){
   p.lead='answered';const n=roll(s,p.id+':outcome')%100, standing=circle().reputation(s).score;
   if(s.legacy?.exit)note(s,`The conversation with ${p.name} closed when you retired.`);
   else if(p.nation!==s.profile.nation)note(s,`${p.name} kept the introduction local after your move.`,p.name);
   else if(p.risky&&!b.deal&&!b.offer&&(!s.club||s.club.owner)&&!s.draft){
    const amount=Math.max(1,F.salary(p.nation,1800+n*18));b.offer={id:p.id,name:p.name,nation:p.nation,amount,risky:true,until:s.day+5};
    note(s,`${p.name} sent an off-books advance with repayment terms. Review it in My Work; there is no commitment yet.`,p.name);
   }else if(!p.risky){
    const contacts=(s.districtLife||=district().state(s)).contacts;
    if(q.choice==='pitch'){
     if(n<35+Math.min(40,standing)&&!b.communityGrant&&!b.offer&&(!s.club||s.club.owner)&&!s.draft){
      b.offer={id:p.id,name:p.name,nation:p.nation,amount:Math.max(1,F.salary(p.nation,350+n*14)),until:s.day+7};note(s,`${p.name} arranged a small, no-strings community pledge for your club project. Review it in My Work.`,p.name);
     }else{const net=circle().network(s);net.credibility=clamp(net.credibility+1,-15,15);note(s,`${p.name} passed your pitch around, but no backer committed. Your project is a little better known.`,p.name);}
    }else if(!contacts.includes('organiser')){
     contacts.push('organiser');districtTrust(s,1);note(s,`${p.name} introduced you to the supporters’ organiser. Trusted district gigs now recognise that introduction.`,p.name);
    }else{
     const net=circle().network(s);net.credibility=clamp(net.credibility+2,-15,15);
     const report=n%2===0&&s.worldVersion&&g.TLTalentNetwork?.discover(s,p.nation,g.TLManagerLife.pool,1,'Workplace referral');
     note(s,report?.length?`${p.name} put ${report[0].name} on your scouting radar. The report is in the Scouting notebook.`:`${p.name} vouched for you in the local football circle. Your connection standing grew.`,p.name);
    }
   }else note(s,`${p.name} declined to make an introduction this time.`,p.name);
  }
 }
 const deal=b.deal;
 if(deal?.status==='active'&&[1,7].includes(deal.due-s.day)&&deal.reminder!==s.day){deal.reminder=s.day;note(s,`The personal advance is due on ${date(deal.due)}. Repay in My Work before that date to avoid default.`,deal.name);}
 if(deal?.status==='active'&&s.day>=deal.due){
  deal.status='defaulted';const severe=roll(s,deal.id+':default')%2===0;
  districtTrust(s,severe?-7:-4);const n=circle().network(s);n.credibility=clamp(n.credibility-(severe?7:4),-15,15);
  b.reviewUntil=s.day+(severe?14:7);note(s,`Your unpaid advance became public. Local trust and connection standing fell. New founding filings are on hold until ${date(b.reviewUntil)}. You can still repay to close the debt.`,deal.name);
 }
}
const workReview=s=>s.workLife?.reviewUntil>s.day?`The off-books funding review holds new founding filings until ${date(s.workLife.reviewUntil)}.`:'';
const action=(cmd,v,label)=>`<button type="button" data-life="${cmd}" data-v="${esc(v)}">${label}</button>`;
function render(s){
 const b=read(s),net=circle().reputation(s),pending=b.people.find(p=>p.id===b.pending?.id),o=b.offer,d=b.deal;
 const openDebt=d&&['active','defaulted'].includes(d.status);
 return `<div class="jm-journal"><div class="jm-journal-stats"><div><small>Local standing</small><b>${net.score}<span> / 100</span></b></div><div><small>Work contacts</small><b>${b.people.length}</b></div><div><small>Local trust</small><b>${district().state(s).trust}</b></div></div>${o?`<article class="jm-work-note ${o.risky?'is-risk':''}"><small>${o.risky?'OFF-BOOKS ADVANCE':'COMMUNITY PLEDGE'}</small><h4>${esc(o.name)} · ${money(s,o.amount)}</h4><p>${o.risky?`Funds go into club savings. Repay ${money(s,Math.ceil(o.amount*1.35))} from your personal wallet within 21 days. Default can damage your standing and delay a founding filing.`:'Goes into club savings. No repayment or ownership stake.'} Offer ends ${date(o.until)}.</p><div class="jm-note-actions">${o.nation===s.profile.nation&&!away(s)&&(!s.club||s.club.owner)&&!s.draft&&!s.legacy?.exit?action('workDeal','accept|'+o.id,'Accept funding'):''}${!s.legacy?.exit?action('workDeal','decline|'+o.id,'Decline'):''}</div></article>`:''}${openDebt?`<article class="jm-work-note is-risk"><small>${d.status==='defaulted'?'OVERDUE':'PERSONAL OBLIGATION'}</small><h4>${money(s,d.owed)} owed to ${esc(d.name)}</h4><p>${d.status==='defaulted'?'Missed deadline':'Repay before'} ${date(d.due)}. Repayment uses the personal wallet, not club savings.</p>${s.legacy?.status!=='Memorial'?action('workDeal','repay','Repay advance'):''}</article>`:''}${pending?`<p class="jm-follow-up">Waiting to hear from ${esc(pending.name)} · ${date(b.pending.due)}</p>`:''}<div class="jm-journal-body"><section><h4>People from work · ${esc(s.profile.nation)}</h4>${b.people.filter(p=>p.nation===s.profile.nation).sort((a,b)=>b.lastShift-a.lastShift).map(p=>{
  const c=conditions(s,p);return `<article class="jm-contact"><div class="jm-initial" aria-hidden="true">${esc(p.name.split(' ').map(w=>w[0]).join(''))}</div><div><b>${esc(p.name)}</b><p>${esc(p.work)} · ${esc(p.nation)}</p><small>${p.connected?'In your network':'New acquaintance'} · Rapport ${p.rapport}/6</small><div class="jm-note-actions">${c.local?(!p.connected?action('workContact','connect|'+p.id,'Exchange contacts'):(c.introduction||c.deal)&&!pending?action('workContact','intro|'+p.id,p.risky?'Hear out an offer':'Ask for a club introduction'):'')+(!pending&&c.pitch?action('workContact','pitch|'+p.id,'Pitch the club project'):'')+(c.personal?action('workContact','personal|'+p.id,'Ask to meet outside work'):''):''}${s.household?.partner?.id===p.id?action('go','household','Open Household'):''}</div></div></article>`;
 }).join('')||'<p>People you meet on shifts will appear here. You decide whether to stay in touch.</p>'}</section><section><h4>Work journal</h4>${b.outcomes.length?`<ol>${b.outcomes.slice(0,7).map(r=>`<li><small>${date(r.day)}</small><p>${esc(r.text)}</p></li>`).join('')}</ol>`:'<p>Introductions, offers and their consequences are recorded here.</p>'}</section></div></div>`;
}
const api={shift,shiftTrust,act,morning,read,render,workReview};g.TLWorkLife=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
