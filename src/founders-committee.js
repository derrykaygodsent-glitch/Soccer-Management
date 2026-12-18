/* Founders' clubs are governed by the people who lent you the pitch.

   A founded club has no distant board of directors: it has three neighbours who put up the ground,
   the kit and the minutes. Their trust is the club's board confidence, and the only way it moves is
   the only way a committee's does - you sit with them when the month comes round, or you do not.

   Nothing here invents a consequence: `boardTrust(s)` is the number the confidence screens already
   read, so a founder's club is judged by its committee instead of by the press. */
(function(g){'use strict';
const D=g.TLData||require('./data');
const envelope=()=>g.TLMailEnvelope||(typeof require==='function'?require('./mail-envelope'):null);
function mail(s,from,text){const E=envelope();if(E)return E.write(s,{from,text,kind:'notice',topic:'committee',subject:'Founders’ committee minutes'});return (s.mail||(s.mail=[])).unshift({day:s.day,from,text,topic:'committee'});}
const dateOf=day=>{const M=g.TLManagerLife;return M&&M.date?M.date(day):String(day);};
const SEATS=[
  {key:'ground',role:'Lent the ground',ask:'Will the pitch hold through the winter?'},
  {key:'kit',role:'Paid for the first kit',ask:'Who is paying for the next set of shirts?'},
  {key:'minutes',role:'Keeps the minutes',ask:'What exactly did we agree last month?'}
];
const given=['Ayo','Mara','Sena','Kofi','Nia','Imani','Rafael','Ama','Jonas','Talia'];
const family=['Mensah','Soro','Varela','Bell','Okoro','Rivas','Novak','Arden','Silva','Mendes'];
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
/* The committee exists for an owner's club and for no other: a hired manager answers to a board. */
function state(s){
  if(!s.club?.owner)return null;
  const c=s.committee||=( {members:null,meetings:0,skipped:0,log:[]} );
  c.log||=[];
  if(!c.members)c.members=SEATS.map(seat=>{const r=D.mulberry32(D.seedFor(s.id+':founder:'+seat.key));return {id:seat.key,role:seat.role,ask:seat.ask,name:given[Math.floor(r()*given.length)]+' '+family[Math.floor(r()*family.length)],gave:seat.role.toLowerCase(),trust:5,met:null,missed:0};});
  return c;
}
const members=s=>state(s)?.members||[];
/* The committee's standing, 0-100, in the same units the confidence screens already use. */
function trust(s){const c=state(s);if(!c||!c.members.length)return null;return Math.round(c.members.reduce((n,m)=>n+m.trust,0)/c.members.length*10);}
function boardTrust(s){const t=trust(s);return t==null?Number(s.media?.boardTrust??50):t;}
/* The founder who is least convinced sets the agenda: trust first, then whoever you saw longest ago. */
function agendaOf(s,c){const list=(c||state(s))?.members||[];return [...list].sort((a,b)=>a.trust-b.trust||(a.met??-1)-(b.met??-1)||a.id.localeCompare(b.id))[0]||null;}
const pending=s=>(s.plans||[]).find(p=>p.kind==='committeeMeeting')||null;
const WINDOW=3;
/* They sit when the month comes round: three days before the date, and not a week early. */
const open=s=>{const p=pending(s);return !!p&&s.day>=p.due-WINDOW;};
/* Four weeks, from the day you last sat with them. */
function schedule(s,day){s.plans=(s.plans||[]).filter(p=>p.kind!=='committeeMeeting');s.plans.push({kind:'committeeMeeting',due:day});return pending(s);}
function attend(s){
  const c=state(s);if(!c)throw Error('This club has no founders’ committee. Its board sits elsewhere.');
  if(s.trip)throw Error('You are away. The committee will not wait for the flight home.');
  if(s.leagueSession||s.practice)throw Error('Finish the match first. The committee sits after football.');
  const plan=pending(s);if(!plan)throw Error('No committee meeting is waiting. They sit once a month.');
  if(s.day<plan.due-WINDOW)throw Error(`The committee sits on ${dateOf(plan.due)}. They will not convene early.`);
  const agenda=agendaOf(s,c);
  for(const m of c.members){m.trust=clamp(m.trust+1,0,10);m.met=s.day;}
  if(agenda)agenda.trust=clamp(agenda.trust+2,0,10);
  c.meetings++;c.skipped=0;
  const line=`You sat with the committee. ${agenda?`${agenda.name}, who ${agenda.gave}, asked ${agenda.ask.toLowerCase()} You answered it.`:'Nobody had a complaint to raise.'}`;
  c.log.unshift({day:s.day,text:line});c.log.length=Math.min(24,c.log.length);
  mail(s,'Founding members',`${line} Standing: ${trust(s)}/100. Thank you for turning up.`);
  schedule(s,s.day+28);
  return {agenda,trust:trust(s),line};
}
/* A meeting that passes unattended is a meeting where you were not there. */
function missed(s,plan){
  const c=state(s);if(!c)return null;
  const agenda=agendaOf(s,c);
  for(const m of c.members){m.trust=clamp(m.trust-1,0,10);m.missed++;if(m===agenda)m.trust=clamp(m.trust-1,0,10);}
  c.skipped=(c.skipped||0)+1;
  const line=`The committee sat on ${dateOf(plan.due)} and you were not there.${agenda?` ${agenda.name} asked ${agenda.ask.toLowerCase()} and got no answer.`:''}`;
  c.log.unshift({day:s.day,text:line});c.log.length=Math.min(24,c.log.length);
  mail(s,'Founding members',`${line} Standing: ${trust(s)}/100. They will sit again on ${dateOf(s.day+28)}.`);
  schedule(s,s.day+28);
  return {line,trust:trust(s)};
}
/* The clock the committee keeps: a first meeting a week after the club exists, then monthly. */
function morning(s){
  const c=state(s);if(!c)return null;
  const plan=pending(s);
  if(!plan)return schedule(s,s.day+7);
  if(s.day>=plan.due)return missed(s,plan);
  return null;
}
function label(t){if(t==null)return null;if(t>=75)return 'Delighted';if(t>=60)return 'Satisfied';if(t>=42)return 'Stable';if(t>=28)return 'Concerned';return 'Under pressure';}
/* One card for the governance page. */
function card(s){
  const c=state(s);if(!c)return '';
  const e=g.TLClubUI?.esc||(x=>String(x??'')),t=trust(s),plan=pending(s),agenda=agendaOf(s,c);
  return `<section class="chb-card chb-wide founders-committee"><header class="chb-card-head"><h3>Founders’ committee</h3><span class="chb-tag">${e(String(label(t)))} · ${t}/100</span></header><p class="chb-copy">This club has no distant board. It has the people who lent you the pitch, paid for the first kit and keep the minutes. Their trust <b>is</b> the club’s board confidence, and it moves when you sit with them, not when the press writes about you.</p><ul class="chb-objectives-list">${c.members.map(m=>`<li data-done="0"><span class="chb-tick">${m.trust>=6?'✓':'·'}</span><span class="chb-obj-text">${e(m.name)} · ${e(m.role)}<small>${m.trust}/10 · ${m.met==null?'never sat with you':`last sat ${dateOf(m.met)}`}${m.missed?` · missed ${m.missed}`:''}${m===agenda?` · will ask: ${e(m.ask)}`:''}</small></span></li>`).join('')}</ul>${plan?`<p class="chb-copy">They sit on ${dateOf(plan.due)}${agenda?` and ${e(agenda.name)} has a question`:' and nobody has raised anything'}.${open(s)?'':' The date is in the calendar.'}</p>${open(s)?'<div class="chb-actions"><button type="button" class="chb-btn" data-life="committeeAttend">Sit with the committee</button></div>':''}`:'<p class="chb-copy">No meeting is scheduled. Turn the page on the calendar.</p>'}</section>`;
}
const api={state,members,trust,boardTrust,agendaOf,pending,schedule,open,attend,missed,morning,label,card,SEATS,WINDOW};g.TLFounders=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
