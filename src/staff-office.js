/* Backroom operations: appointments own recurring work, targets, reports and transfer recommendations. */
(function(g){'use strict';
const D=g.TLData||require('./data'),F=g.TLFASeason||require('./fa-season'),R=g.TLDynamics||require('./team-dynamics'),Mind=g.TLPlayerMind||require('./player-intelligence');
const specs=[
 {name:'Assistant coach',group:'Coaching',mark:'AC',wage:260,duties:['First-team sharpness','Develop under-23s'],task:'coaching'},
 {name:'Physio',group:'Medical',mark:'PH',wage:210,duties:['Fitness recovery','Injury rehabilitation'],task:'physio'},
 {name:'Youth scout',group:'Scouting',mark:'YS',wage:180,duties:['Local prospects','Find a goalkeeper'],task:'scout'},
 {name:'Head coach',group:'Coaching',mark:'HC',wage:520,duties:['Plan the first-team week','Develop under-23s'],task:'coach'},
 {name:'Tactical coach',group:'Coaching',mark:'TC',wage:430,duties:['Current tactic','Defensive shape'],task:'tactics'},
 {name:'Goalkeeping coach',group:'Coaching',mark:'GK',wage:350,duties:['Senior keepers','Youth keepers'],task:'keeper'},
 {name:'Fitness coach',group:'Coaching',mark:'FC',wage:380,duties:['Condition & recovery','Match fitness'],task:'fitness'},
 {name:'Youth development coach',group:'Academy',mark:'YD',wage:390,duties:['Technical development','Physical development'],task:'development'},
 {name:'Sports scientist',group:'Medical',mark:'SS',wage:420,duties:['Injury prevention','Training load'],task:'science'},
 {name:'Chief scout',group:'Recruitment',mark:'CS',wage:480,duties:['First-team targets','Under-21 prospects'],task:'scout'},
 {name:'First-team scout',group:'Recruitment',mark:'FS',wage:310,duties:['First-team targets','Value signings'],task:'scout'},
 {name:'Recruitment analyst',group:'Recruitment',mark:'RA',wage:390,duties:['Evaluate reports','Compare contract cost'],task:'analysis'},
 {name:'Director of football',group:'Recruitment',mark:'DoF',wage:780,duties:['First-team recruitment','Squad succession'],task:'director'},
 {name:'Contract negotiator',group:'Recruitment',mark:'CN',wage:540,duties:['Prepare transfer terms','Review renewals'],task:'negotiator'},
 {name:'Performance analyst',group:'Analysis',mark:'PA',wage:370,duties:['Team performance','Upcoming opponent'],task:'analysis'},
 {name:'Academy manager',group:'Academy',mark:'AM',wage:460,duties:['Youth pathway','Find academy prospects'],task:'academy'},
];
const roles=specs.map(x=>x.name),cash=n=>(g.TLLuma||require('./luma')).format(n),rate=(s,n)=>F.rate(s,s.profile.nation,n,'wages'),date=day=>{const iso=(g.TLManagerLife||require('./manager-life')).iso(Number(day)),d=new Date(iso+'T12:00:00Z');return Number.isNaN(d.getTime())?iso:d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});},clip=(x,a,b)=>Math.max(a,Math.min(b,x));
function candidate(s,i,j){const h=D.seedFor([s.id,s.club.name,i,j].join('|'))>>>0,P=g.TLWorldPeople||require('./world-people'),who=P.person('staff:'+[s.id,s.club.name,i,j].join('|'),{club:s.club.name});return {name:who.name,nation:who.nation,tribe:who.tribe,skill:55+(h%13)+j*20,wage:rate(s,specs[i].wage+j*125),fee:2500+j*1000};}
function member(s,i,j=0){const c=candidate(s,i,j);return {...c,duty:0,joined:s.day,end:s.day+182,next:s.day+7,weeks:0,hits:0,periodHits:0,periodWeeks:0,periodStart:s.day,grade:50,log:[],arrears:0,target:3};}
function read(s){if(!s.club)return null;const o=s.club.staffOffice||{};return {cap:0,spent:0,from:s.day,...o,debts:o.debts||[],recommendations:o.recommendations||[],approvals:o.approvals||[],members:Object.fromEntries(roles.flatMap((role,i)=>(s.staff||[]).includes(role)?[[i,o.members?.[i]||member(s,i)]]:[]))};}
const reportAreas={training:{title:'Training staff reports',roles:[0,3,4,5,6]},development:{title:'Player-development reports',roles:[7,15]},medical:{title:'Medical staff reports',roles:[1,6,8]},scouting:{title:'Scouting and recruitment reports',roles:[2,9,10,11,12,13,14]}};
function performance(m){if(m.lastReview==null)return {label:'Awaiting first review',tone:'info',score:null};const score=Number(m.grade)||0;return score>=120?{label:'Overperforming',tone:'high',score}:score>=100?{label:'On target',tone:'good',score}:score>=50?{label:'Needs support',tone:'warn',score}:{label:'Failing target',tone:'low',score};}
function assignments(s,area){const group=reportAreas[area];if(!group||!s.club)return [];const {members}=read(s);return group.roles.flatMap(i=>{const m=members[i],spec=specs[i];return m?[{staff:m.name,role:spec.name,duty:spec.duties[m.duty]||spec.duties[0],next:m.next}]:[];}).sort((a,b)=>a.next-b.next);}
function reports(s,area,limit=6){const group=reportAreas[area];if(!s.club||!group)return [];const o=read(s);return group.roles.flatMap(i=>{const m=o.members[i];if(!m)return [];return (m.log||[]).map(row=>({day:row.day,role:specs[i].name,staff:m.name,duty:specs[i].duties[m.duty]||specs[i].duties[0],text:row.text,success:!!row.success,player:row.player,performance:performance(m)}));}).sort((a,b)=>b.day-a.day).slice(0,limit);}
function reportPanel(s,area){const group=reportAreas[area];if(!group||!s.club)return '';const e=g.TLClubUI?.esc||String,o=read(s),team=group.roles.map(i=>({i,m:o.members[i],spec:specs[i]})).filter(x=>x.m);if(!team.length)return `<section class="org-agenda staff-destination-reports"><header><small>BACKROOM ACCOUNTABILITY</small><h3>${group.title}</h3></header><p class="staff-report-empty">No relevant staff appointed. Delegate the work in Staff; you remain responsible until then.</p><button data-life="go" data-v="staff">Open staff office</button></section>`;const work=reports(s,area,5),assigned=team.map(({i,m,spec})=>{const score=performance(m);return `<div class="staff-assignment"><b>${e(m.name)}</b><span>${e(spec.name)} · ${e(spec.duties[m.duty]||spec.duties[0])} · next report due ${e(date(m.next))}</span><em class="staff-rating staff-rating-${score.tone}">${e(score.label)}${score.score==null?'':' · '+score.score+'/120'}</em></div>`;}).join(''),items=work.map(r=>`<article class="staff-destination-report"><div><b>${e(r.staff)}</b><small>${e(r.role)} · ${e(r.duty)} · ${e(date(r.day))}</small><em class="staff-report-state ${r.success?'is-delivered':'needs-attention'}">${r.success?'Delivered':'Needs follow-up'}</em></div><p>${e(r.text)}</p></article>`).join('');const phoneFold=!!(g.matchMedia&&g.matchMedia('(max-width:720px)').matches)&&work.length>2,logHtml=`<div class="staff-destination-log">${items||'<p class="staff-report-empty">No completed reports yet. The assigned staff member’s first update is due on the date shown in Staff.</p>'}</div>`;return `<section class="org-agenda staff-destination-reports"><header><small>BACKROOM ACCOUNTABILITY</small><h3>${group.title}</h3><p>Named responsibility, latest completed work and the current review rating. Ratings inform your decisions; contracts remain under your control.</p></header><div class="staff-assignments">${assigned}</div>${phoneFold?`<div class="phone-fold staff-log-fold" data-phone-fold><button type="button" class="phone-fold-toggle" data-phone-toggle aria-expanded="false"><span>Latest reports · ${work.length}</span><small>Show</small></button><div class="phone-fold-body">${logHtml}</div></div>`:logHtml}<button data-life="go" data-v="staff">Review staff and assignments</button></section>`;}
function remove(s,o,i,m){if(m.arrears)o.debts.push({name:m.name,amount:m.arrears});delete o.members[i];if(o.renewalPolicy?.owner===String(i))o.renewalPolicy={...o.renewalPolicy,owner:'manager'};s.staff=s.staff.filter(r=>r!==roles[i]);}
const trainingRoles=[3,0];
const developmentAttributes=['corners','crossing','dribbling','finishing','firstTouch','freeKicks','passing','tackling','technique','acceleration','agility','balance','jumpingReach','naturalFitness','pace','stamina','strength'];
function individualTrainingControl(s,o=read(s)){
  const owner=o?.individualTrainingOwner||'manager', available=[7,15].some(i=>{const m=o?.members?.[i];return !!m&&!m.arrears&&m.end>s.day;});
  return {owner,available,staff:owner==='staff'&&available?'Youth development staff':null};
}
function trainingControl(s,o=read(s)){
  const owner=o?.trainingOwner||'auto';
  const available=m=>!!m&&!m.arrears&&m.end>s.day;
  const role=owner==='auto'?(trainingRoles.find(i=>available(o?.members?.[i]))??trainingRoles.find(i=>o?.members?.[i])):trainingRoles.find(i=>String(i)===owner);
  const coach=role==null?null:o?.members?.[role]||null;
  return {owner,coach,role:coach?roles[role]:null,active:available(coach),review:o?.trainingReview||null};
}
// One planning review per week. A change of owner never replaces a booked session.
function planTraining(s,pool,o,fixtureDays){
  const control=trainingControl(s,o), coach=control.coach;
  if(!control.active||!s.roster?.length||o.trainingReview&&s.day-o.trainingReview.day<7)return;
  const roster=squad(s,pool);
  if(!roster.length)return;
  const record=(text,due)=>{o.trainingReview={day:s.day,staff:coach.name,role:control.role,text,...(due==null?{}:{due})};};
  if((s.plans||[]).some(p=>p.kind==='training'))return record('Kept the team practice already on the calendar.');
  let matches;
  try{matches=new Set(fixtureDays||((g.TLMatchesDesk||require('./matches-desk')).ledger(s).ahead.map(f=>f.day)));}
  catch{return record('Practice not booked: the fixture list could not be checked.');}
  const states=Object.values(R.snapshot(s,roster).players).filter(v=>!v.knock);
  if(!states.length)return record('Practice not booked: no players available.');
  const tired=states.filter(v=>v.fitness<70).length/states.length;
  const days=[1,2,3,4,5,6,7].map(d=>s.day+d).filter(d=>!matches.has(d)&&!matches.has(d+1)&&!matches.has(d-1));
  const due=days.find(d=>d>=s.day+(tired>=1/3?(coach.skill>=75?3:2):1));
  if(due==null)return record('Practice not booked: no suitable day between fixtures.');
  (s.plans||=[]).push({kind:'training',id:'Team practice',due,trainingBy:{name:coach.name,role:control.role}});
  record(tired>=1/3?'Booked team practice after allowing extra recovery.':'Booked team practice away from matchdays.',due);
}
const renewalRoles=[12,13], renewalScores=[75,100,120], renewalReserves=[4,8,12], renewalTerms=[13,26];
const renewalDefaults={owner:'manager',score:100,reserve:8,weeks:26};
function renewalPolicy(o){return {...renewalDefaults,...o.renewalPolicy};}
function setRenewalPolicy(o,v){
  const owner=String(v?.owner), score=Number(v?.score), reserve=Number(v?.reserve), weeks=Number(v?.weeks);
  if(!['manager',...renewalRoles.filter(i=>o.members[i]).map(String)].includes(owner)||!renewalScores.includes(score)||!renewalReserves.includes(reserve)||!renewalTerms.includes(weeks))throw Error('Choose an appointed delegate and valid renewal rules.');
  o.renewalPolicy={owner,score,reserve,weeks};
}
function renewalBlock(s,o,i){
  const m=o.members[i], rule=renewalPolicy(o), delegate=o.members[rule.owner];
  if(m.managerRenewal||rule.owner==='manager')return 'Reserved for the manager.';
  if(rule.owner===String(i))return 'The delegate cannot renew their own contract.';
  if(!delegate||delegate.end<=s.day||delegate.arrears)return 'The assigned delegate is unavailable.';
  if(m.ask)return 'A pay request is open.';
  if(m.lastReview==null||s.day-m.lastReview>35)return 'No recent completed performance review.';
  if(performance(m).score<rule.score)return `Latest rating is below ${rule.score}% of target.`;
  if(o.debts.some(d=>d.amount>0)||Object.values(o.members).some(x=>x.arrears>0))return 'The club owes staff wages.';
  const payroll=Object.values(o.members).reduce((n,x)=>n+x.wage,0);
  if(s.fund<payroll*rule.reserve)return `Club funds do not cover ${rule.reserve} weeks of staff payroll.`;
  return '';
}
function contractLog(s,o,i,status,by,text){
  const m=o.members[i], log=o.renewalLog||=[];
  log.unshift({day:s.day,name:m.name,role:roles[i],status,by,text});
  log.length=Math.min(48,log.length);
}
function extendContract(s,o,i,weeks,by){
  const m=o.members[i];m.end+=weeks*7;delete m.renewalHold;
  contractLog(s,o,i,'Renewed',by,`Extended ${weeks} weeks at ${cash(m.wage)}/week. New end date: ${date(m.end)}.`);
  s.mail.unshift({day:s.day,from:by,topic:'staff',text:`${m.name} (${roles[i]}) renewed for ${weeks} weeks at their current wage. The decision is in Staff contracts.`});
}
function runRenewals(s,o){
  const rule=renewalPolicy(o);
  if(rule.owner==='manager')return;
  for(const [i,m] of Object.entries(o.members)){
    if(m.end<=s.day||m.end-s.day>28)continue;
    const reason=renewalBlock(s,o,i), delegate=o.members[rule.owner];
    if(!reason){extendContract(s,o,i,rule.weeks,delegate.name);continue;}
    const by=delegate?.name||'Club secretary';
    if(m.renewalHold?.end===m.end&&m.renewalHold?.reason===reason&&m.renewalHold?.by===by)continue;
    m.renewalHold={end:m.end,reason,by};
    contractLog(s,o,i,'Left to manager',by,reason);
  }
}
function act(s,cmd,v){if(!s.club)throw Error('Take charge of a club to manage staff.');const check=(ok,msg)=>{if(!ok)throw Error(msg);};if(cmd==='trainingFocus'){const id=String(v?.id||''),attribute=String(v?.attribute||''),owner=individualTrainingControl(s).owner;check(s.roster.includes(id),'Choose a current squad player.');check(!attribute||developmentAttributes.includes(attribute),'Choose a valid individual training focus.');check(owner!=='staff'||s.trainingFocusOverrides?.[id]||s.trainingFocus?.[id],'Take manager control of this player before changing their focus.');s.trainingFocus||={};s.trainingFocusOverrides||={};if(attribute){s.trainingFocus[id]=attribute;s.trainingFocusOverrides[id]=true;}else{delete s.trainingFocus[id];if(owner==='manager')delete s.trainingFocusOverrides[id];}return;}if(cmd==='trainingFocusOverride'){const id=String(v?.id||''),owner=String(v?.owner||'');check(s.roster.includes(id),'Choose a current squad player.');check(individualTrainingControl(s).owner==='staff','Delegate individual training to staff first.');check(['manager','staff'].includes(owner),'Choose manager or staff responsibility.');s.trainingFocusOverrides||={};s.trainingFocus||={};if(owner==='manager')s.trainingFocusOverrides[id]=true;else{delete s.trainingFocusOverrides[id];delete s.trainingFocus[id];}return;}if(cmd==='staffIndividualTrainingOwner'){const owner=String(v);check(['manager','staff'].includes(owner),'Choose the manager or coaching staff.');check(owner!=='staff'||individualTrainingControl(s).available,'Appoint an active Youth Development Coach or Academy Manager before delegating.');(s.club.staffOffice=read(s)).individualTrainingOwner=owner;return;}const o=s.club.staffOffice=read(s),[a,b]=String(v).split('|'),i=Number(a),j=Number(b);if(cmd==='staffRenewalPolicy'){setRenewalPolicy(o,v);return;}if(cmd==='staffTrainingOwner'){check(['auto','manager',...trainingRoles.filter(n=>o.members[n]).map(String)].includes(a),'Choose the manager or an appointed coach.');o.trainingOwner=a;return;}if(cmd==='staffBudget'){const cap=Number(a);check([0,250,750,1500,5000,10000].includes(cap),'Choose a scouting cap.');o.cap=cap;return;}check(Number.isInteger(i)&&specs[i],'Unknown staff role.');const m=o.members[i];if(cmd==='staffHire'){check(!m&&[0,1].includes(j),'This position is already filled or the candidate is unavailable.');const hire=member(s,i,j);check(s.fund>=hire.fee+hire.wage,'Keep the signing fee and one week of wages in club funds.');s.fund-=hire.fee;(g.TLBooks||require('./club-books')).spend(s,'fees',hire.fee);s.staff.push(roles[i]);o.members[i]=hire;return;}check(m,'This position is vacant.');if(cmd==='staffReserveRenewal'){m.managerRenewal=!m.managerRenewal;}else if(cmd==='staffDuty'){check(Number.isInteger(j)&&specs[i].duties[j],'Unknown responsibility.');m.duty=j;}else if(cmd==='staffTarget'){const n=Number(b);check([2,3,4].includes(n),'Choose a target of two, three or four productive assignments a month.');m.target=n;}else if(cmd==='staffRaise'){check(m.ask&&s.fund>=m.ask,'No affordable salary request is pending.');m.wage=m.ask;delete m.ask;m.review=s.day;}else if(cmd==='staffRenew'){check(m.end>s.day&&m.end-s.day<=42,'Renewals open in the final six weeks.');extendContract(s,o,i,26,s.profile.name||'Manager');}else if(cmd==='staffDismiss'){check(s.fund>=m.wage,'One week of severance is required.');s.fund-=m.wage;(g.TLBooks||require('./club-books')).spend(s,'wages',m.wage);contractLog(s,o,i,'Dismissed',s.profile.name||'Manager',`One week of severance paid (${cash(m.wage)}).`);remove(s,o,i,m);}else throw Error('Unknown personnel decision.');}
function squad(s,pool){return pool.filter(p=>s.roster.includes(p.id));}
function report(o,p,m,kind,s){const existing=o.recommendations.find(x=>x.id===p.id&&x.status!=='declined'&&x.status!=='signed');if(existing){existing.seenBy=[...new Set([...(existing.seenBy||[]),m.name])];return existing;}const val=Math.max(500,p.value||10000),r={id:p.id,name:p.name,pos:p.pos,age:p.age,nation:p.nation,club:p.club||'Free agent',scout:m.name,day:s.day,kind,grade:null,status:'new',fee:Math.max(0,Math.round(val/100)*100),wage:rate(s,Math.max(80,Math.round(val/1000))),seenBy:[m.name]};o.recommendations.unshift(r);o.recommendations=o.recommendations.slice(0,40);((s.fieldNotes||={})[p.nation]||=[]).push(p.id);s.fieldNotes[p.nation]=[...new Set(s.fieldNotes[p.nation])];return r;}
function tacticalWork(s,team,m,kind){const B=g.TLMatchBoard,Z=g.TLZones;if(!B||!Z||!team.length)return null;const plan=B.active(s),sheet=B.sheet(s.tactic,plan,team);let n=0;for(const slot of sheet.slots){const p=slot.player,defensive=['GK','CB','LB','RB','LWB','RWB','DM'].includes(slot.position);if(!p||kind==='keeper'&&p.pos!=='GK'||kind==='development'&&p.age>23||kind==='tactics'&&m.duty===1&&!defensive)continue;const row=(s.boardReps||={})[p.id]||((s.boardReps||={})[p.id]={});const keys=kind==='tactics'?[slot.job[0],slot.scheme,'zone:'+slot.position]:[slot.job[0],slot.scheme];for(const key of keys)if(key)row[key]=Math.min(20,(row[key]||0)+1);n++;}return n?`${m.name} rehearsed ${m.duty&&kind==='tactics'?'the defensive unit':kind==='keeper'?'goalkeeper roles':s.tactic} with ${n} players.`:null;}
function coachWork(s,pool,m,i){const team=squad(s,pool),spec=specs[i],duty=m.duty;let text;
 if(i===0){const choices=team.filter(p=>p.age<=23===!!duty).map(p=>({p,v:R.state(s,p)})).filter(x=>!x.v.knock&&x.v.sharp<100).sort((a,b)=>a.v.sharp-b.v.sharp);const t=choices[0];if(t){t.v.sharp=Math.min(100,t.v.sharp+(m.skill>=75?5:3));s.dressing=R.room(s);s.dressing.people[t.p.id]=t.v;text=`${spec.duties[duty]} · ${t.p.name}: sharpness ${t.v.sharp}%.`;}}
 else if(i===1){const choices=team.map(p=>({p,v:R.state(s,p)})).filter(x=>duty?x.v.knock:x.v.fitness<100).sort((a,b)=>duty?a.v.fitness-b.v.fitness:a.v.fitness-b.v.fitness);const t=choices[0];if(t){if(duty)t.v.injuredUntil=Math.max(s.day,t.v.injuredUntil-1);else t.v.fitness=Math.min(100,t.v.fitness+(m.skill>=75?5:3));s.dressing=R.room(s);s.dressing.people[t.p.id]=t.v;text=`${spec.duties[duty]} · ${t.p.name}: ${duty?'recovery brought forward one day':'condition '+t.v.fitness+'%'}.`;}}
 else if(['coach','tactics'].includes(spec.task)){text=tacticalWork(s,team,m,spec.task);if(text&&spec.task==='coach')for(const p of team){const v=R.state(s,p);if(!v.knock&&v.sharp<99){v.sharp=Math.min(100,v.sharp+(m.skill>=75?2:1));(s.dressing=R.room(s)).people[p.id]=v;}}}
 else if(spec.task==='keeper'){const gks=team.filter(p=>p.pos==='GK'&&(duty?p.age<=23:true)).map(p=>({p,v:R.state(s,p)})).filter(x=>!x.v.knock&&x.v.sharp<100).sort((a,b)=>a.v.sharp-b.v.sharp);const t=gks[0];if(t){t.v.sharp=Math.min(100,t.v.sharp+(m.skill>=75?6:4));(s.dressing=R.room(s)).people[t.p.id]=t.v;text=`${spec.duties[duty]} · ${t.p.name} to ${t.v.sharp}% sharpness.`;}}
 else if(spec.task==='fitness'||spec.task==='science'){if(spec.task==='science'&&duty===0){const t=team.map(p=>({p,v:R.state(s,p)})).filter(x=>x.v.knock).sort((a,b)=>a.v.injuredUntil-b.v.injuredUntil)[0];if(t){t.v.injuredUntil=Math.max(s.day,t.v.injuredUntil-1);(s.dressing=R.room(s)).people[t.p.id]=t.v;text=`Injury prevention review · ${t.p.name}’s return brought forward one day.`;}}else{const candidates=team.map(p=>({p,v:R.state(s,p)})).filter(x=>!x.v.knock&&x.v.fitness<100).sort((a,b)=>a.v.fitness-b.v.fitness),t=candidates[0];if(t){t.v.fitness=Math.min(100,t.v.fitness+(m.skill>=75?5:3));if(spec.task==='science')t.v.sharp=Math.max(0,t.v.sharp-1);(s.dressing=R.room(s)).people[t.p.id]=t.v;text=`${spec.duties[duty]} · ${t.p.name} to ${t.v.fitness}% condition.`;}}}
 else if(spec.task==='development'||spec.task==='academy'){
   const players=team.filter(p=>p.age<=23&&(spec.task==='academy'?p.age<=18:true)).map(p=>({p,v:R.state(s,p)})).filter(x=>!x.v.knock).sort((a,b)=>(a.p.age-b.p.age)||((s.staffGrowth?.[a.p.id]?.sessions||0)-(s.staffGrowth?.[b.p.id]?.sessions||0)));
   const t=players[0];if(t){const progress=(s.staffGrowth||={})[t.p.id]||((s.staffGrowth||={})[t.p.id]={sessions:0,points:0,history:[]});progress.sessions++;progress.points++;const groups=duty===0?['corners','crossing','dribbling','finishing','firstTouch','freeKicks','passing','tackling','technique']:['acceleration','agility','balance','jumpingReach','naturalFitness','pace','stamina','strength'],ratings=Mind.read(t.p).ratings,focus=s.trainingFocus?.[t.p.id],key=focus&&developmentAttributes.includes(focus)&&Number(t.p.attrs?.[focus]??ratings[focus]??0)<20?focus:groups.map(k=>[k,Number(t.p.attrs?.[k]??ratings[k]??0)]).filter(([,value])=>value<20).sort((a,b)=>a[1]-b[1])[0]?.[0];let grown='';const block=m.skill>=75?3:4;if(progress.points>=block&&key){const g=(s.playerGrowth||={})[t.p.id]||((s.playerGrowth||={})[t.p.id]={attrs:{},log:[]});g.attrs[key]=(g.attrs[key]||0)+1;g.log||=[];g.log.unshift({day:s.day,staff:m.name,attribute:key,delta:1,source:spec.name});g.log=g.log.slice(0,12);progress.points=0;grown=` · ${key} +1 after a ${block===3?'three':'four'}-week block`;}text=`${spec.duties[duty]} · ${t.p.name}: development session ${progress.sessions}${grown}.`;}}
 return text||`${spec.duties[duty]} · no eligible player this week; work reviewed.`;
}
function scoutWork(s,pool,m,o,i){const fee=F.rate(s,s.profile.nation,100),used=new Set(o.recommendations.filter(x=>x.status!=='declined'&&x.status!=='signed').map(x=>x.id)),duty=specs[i].duties[m.duty].toLowerCase(),matchesDuty=p=>i===2&&m.duty===1?p.pos==='GK':i===2?p.age<=23:specs[i].task==='academy'||duty.includes('under-21')||duty.includes('youth')?p.age<=21:duty.includes('value')?(!p.club||(p.value||0)<60000):true;let targets=pool.filter(p=>!s.roster.includes(p.id)&&!used.has(p.id)&&p.nation===s.profile.nation&&(i===2?!p.club:true)&&matchesDuty(p));
 if(fee>o.cap-o.spent||fee>s.fund)return `Field visit blocked · budget is ${cash(Math.max(0,o.cap-o.spent))} remaining; visit costs ${cash(fee)}.`;
 if(!targets.length)targets=pool.filter(p=>!s.roster.includes(p.id)&&!used.has(p.id)&&(p.home||p.nation)===s.profile.nation&&(!p.club||p.club!==s.club.name)&&matchesDuty(p));
 if(!targets.length)return 'Search complete · no new eligible player in this assignment.';
 targets.sort((a,b)=>(D.ROLE_WEIGHTS[b.pos]?.(b.attrs)||0)-(D.ROLE_WEIGHTS[a.pos]?.(a.attrs)||0)||a.age-b.age);
 const seen=targets.slice(0,m.skill>=75?5:2),p=seen[(D.seedFor(m.name+s.day)>>>0)%seen.length];s.fund-=fee;o.spent+=fee;(g.TLBooks||require('./club-books')).spend(s,'travel',fee);const r=report(o,p,m,'staff scouting',s);return {text:`Filed ${m.skill>=75?'a '+seen.length+'-player shortlist':'a player report'} on ${p.name} · ${cash(fee)} fieldwork.`,player:p.id};
}
function doWork(s,pool,o,i,m){const spec=specs[i];if(spec.task==='scout')return scoutWork(s,pool,m,o,i);if(['coach','coaching','tactics','keeper','fitness','science','development','academy'].includes(spec.task))return coachWork(s,pool,m,i);if(spec.task==='analysis'&&i===14){const team=squad(s,pool),work=team.map(p=>s.dressing?.workload?.[p.id]||{}),minutes=work.reduce((n,x)=>n+(x.minutes||0),0),sessions=work.reduce((n,x)=>n+(x.sessions||0),0),snap=R.snapshot(s,team).players,fitness=team.length?Math.round(team.reduce((n,p)=>n+(snap[p.id]?.fitness||0),0)/team.length):0;const briefing={day:s.day,staff:m.name,minutes,sessions,fitness,summary:`First-team review: ${minutes} squad minutes logged, ${sessions} training sessions and ${fitness}% average condition.`};(s.staffBriefings||=[]).unshift(briefing);s.staffBriefings.length=Math.min(20,s.staffBriefings.length);return briefing.summary;}
 if(spec.task==='analysis'){
 const r=o.recommendations.find(x=>x.status==='new'||x.grade==null);if(r){const p=pool.find(x=>x.id===r.id);if(p){const weights=D.ROLE_WEIGHTS[p.pos],ability=weights?Math.round(100*weights(p.attrs)/weights(new Proxy({}, {get:()=>1}))):50;r.grade=clip(Math.round((ability*.55+(m.skill*.45))+(D.seedFor(p.id+m.name)%13)-6),1,99);r.analysis=m.name;r.analyzed=s.day;r.status='assessed';return `Evaluated ${p.name}: ${r.grade}/100 football fit, ${cash(r.fee+4*r.wage)} estimated first-year commitment.`;}}
 return 'No new scouting report to assess; monitoring the recruitment shortlist.';}
 if(spec.task==='director'||spec.task==='negotiator'){
   if(spec.task==='negotiator'&&m.duty===1){const deals=Object.entries(s.contracts||{}).map(([id,c])=>({id,c,p:pool.find(x=>x.id===id)})).filter(x=>x.p&&s.roster.includes(x.id)&&x.c.end-s.day<=120).sort((a,b)=>a.c.end-b.c.end);const x=deals[0];if(x){const text=`Renewal brief: ${x.p.name} · contract expires ${date(x.c.end)} · current wage ${cash(x.c.wage||0)}.`;(s.staffBriefings||=[]).unshift({day:s.day,staff:m.name,player:x.id,summary:text});return text;}return 'No first-team contracts enter the renewal window this week.';}
   const r=o.recommendations.find(x=>x.status==='assessed'&&(spec.task!=='director'||m.duty===0||x.age<=21)&&!o.approvals.some(a=>a.id===x.id&&['pending','offer submitted'].includes(a.status)));
   if(r){r.status='terms prepared';const approval={id:r.id,name:r.name,pos:r.pos,day:s.day,preparedBy:m.name,grade:r.grade,fee:r.fee,wage:r.wage,status:'pending',role:spec.name};o.approvals.unshift(approval);return `${m.name} prepared a ${cash(r.fee)} transfer and ${cash(r.wage)}/week contract for ${r.name}. Manager signature required.`;}
   return 'Recruitment desk reviewed; waiting for an assessed scout recommendation.';}
 return `${spec.duties[m.duty]} · weekly report filed.`;
}
function approve(s,id,pool){const o=s.club?.staffOffice&&read(s);if(!o)throw Error('No staff office is active.');const a=o.approvals.find(x=>x.id===id&&x.status==='pending'),p=pool.find(x=>x.id===id);if(!a||!p)throw Error('This staff proposal is no longer available.');if(!s.staff.includes('Director of football')&&!s.staff.includes('Contract negotiator'))throw Error('Hire a director of football or contract negotiator to prepare a signing proposal.');const known=(g.TLFieldwork||require('./scouting-travel')).known(s,p);if(!known)throw Error('The scout report has not completed fieldwork on this player yet.');if(p.club)(g.TLMarket||require('./transfer-market')).order(s,p,pool,'buy');else (g.TLContracts||require('./player-contracts')).offer(s,p,'standard');a.status='offer submitted';a.approved=s.day;a.signature=s.profile.name;const r=o.recommendations.find(x=>x.id===id);if(r)r.status='offer submitted';return;}
function finishDeal(s,id){const o=s.club?.staffOffice;if(!o)return;const a=o.approvals?.find(x=>x.id===id&&x.status==='offer submitted');if(!a)return;const signed=s.roster.includes(id)&&s.contracts?.[id];a.status=signed?'signed':'failed';a.completed=s.day;const r=o.recommendations?.find(x=>x.id===id);if(r)r.status=signed?'signed':'deal fell through';if(signed)s.mail.unshift({day:s.day,from:'Club secretary',topic:'staff',text:`Staff proposal completed: ${a.name} joined after your signature. ${a.preparedBy} prepared the deal.`});}
function morning(s,pool){if(!s.club||(!s.staff?.length&&!s.club.staffOffice))return;const o=s.club.staffOffice=read(s);if(s.day-o.from>=28){o.from=s.day;o.spent=0;}for(const d of o.debts){const pay=Math.min(Math.max(0,s.fund),d.amount);s.fund-=pay;d.amount-=pay;if(pay)(g.TLBooks||require('./club-books')).spend(s,'wages',pay);}o.debts=o.debts.filter(d=>d.amount);
 for(const [k,m] of Object.entries(o.members)){const i=+k,spec=specs[i];if(s.day>=m.next){m.next+=7;m.arrears+=m.wage;const pay=Math.min(m.arrears,Math.max(0,s.fund));s.fund-=pay;m.arrears-=pay;if(pay)(g.TLBooks||require('./club-books')).spend(s,'wages',pay);m.weeks++;m.periodWeeks=(m.periodWeeks||0)+1;let text='Payroll shortfall · assignment paused',success=false,player=null;if(!m.arrears){const result=doWork(s,pool,o,i,m);text=typeof result==='string'?result:result.text;player=typeof result==='string'?null:result.player;success=!/paused|blocked|no eligible|no new eligible|waiting for|no new scouting|No first-team contracts/i.test(text);if(success){m.hits++;m.periodHits=(m.periodHits||0)+1;}}
  m.log.unshift({day:s.day,text,success,player});m.log.length=Math.min(16,m.log.length);
  if(s.day-(m.periodStart??m.joined)>=28){m.grade=clip(Math.round(100*(m.periodHits||0)/Math.max(1,m.target||3)),0,120);m.lastReview=s.day;m.lastTarget=m.target;m.reviewResult=performance(m).label;const history=m.reviews||=[];history.unshift({day:s.day,score:m.grade,delivered:m.periodHits||0,target:m.lastTarget||3,assignments:m.periodWeeks||0});history.length=Math.min(8,history.length);if((m.periodHits||0)<(m.target||3))s.mail.unshift({day:s.day,from:'Club secretary',topic:'staff',text:`${m.name} completed ${m.periodHits||0} of ${m.target||3} assigned weekly tasks. Review the work log and rating in Staff; you decide whether to support, reassign, renew or dismiss.`});m.periodHits=0;m.periodWeeks=0;m.periodStart=s.day;}
  if(!m.ask&&m.hits>=3&&s.day-(m.review??m.joined)>=28){m.ask=Math.ceil(m.wage*1.12);s.mail.unshift({day:s.day,from:m.name,topic:'staff',text:`I’d like to discuss a weekly wage of ${cash(m.ask)}. My work record is in Staff.`});}
 }
 }
 runRenewals(s,o);
 for(const [i,m] of Object.entries(o.members)){
  const spec=specs[i];
  if(s.day===m.end-28)s.mail.unshift({day:s.day,from:'Club secretary',topic:'staff',text:`${m.name} has four weeks left. Check Staff contracts before the deal expires.`});
  if(s.day>=m.end){contractLog(s,o,i,'Expired','Club secretary','Contract ended without a renewal.');remove(s,o,i,m);s.mail.unshift({day:s.day,from:'Club secretary',text:`${m.name} completed their contract. The ${spec.name} position is now open.`});}
 }
 planTraining(s,pool,o);
}
function render(s,tab='overview',focus=null,roleFocus=null){
  const e=g.TLClubUI.esc;
  const button=(cmd,value,label,disabled=false)=>`<button type="button" data-life="${cmd}" data-v="${e(value)}" ${disabled?'disabled':''}>${e(label)}</button>`;
  const switchTo=(id,label)=>`<button type="button" data-staff-tab="${id}">${e(label)}</button>`;
  if(!s.club)return `<section class="backroom"><header class="brm-title"><small>Club operations</small><h1>Backroom &amp; recruitment</h1></header><p>Take charge of a club to appoint staff and set responsibilities.</p></section>`;
  const o=read(s), control=trainingControl(s,o), rule=renewalPolicy(o);
  const team=Object.entries(o.members).map(([i,m])=>({i:+i,m,spec:specs[i]}));
  const vacancies=specs.map((spec,i)=>({spec,i})).filter(x=>!o.members[x.i]);
  const pending=o.approvals.filter(x=>x.status==='pending');
  const reportStates=o.recommendations.filter(r=>!pending.some(a=>a.id===r.id));
  const tabs=[['overview','Control room'],['people','Staff & duties'],['contracts','Staff contracts'],['recruitment','Hire staff'],['pipeline','Player pipeline'],['reports','Work log']];
  const view=tabs.some(([id])=>id===tab)?tab:'overview';
  const badge=(text,tone='')=>`<span class="brm-badge" data-tone="${tone}">${e(text)}</span>`;
  const score=m=>{const r=performance(m);return badge(r.score==null?r.label:`${r.label} · ${r.score}/120`,r.tone);};
  const current=team.find(x=>x.i===focus)||team.find(x=>x.m.arrears||x.m.ask||x.m.end-s.day<=42)||team[0];
  const vacancy=vacancies.find(x=>x.i===roleFocus)||vacancies[0];
  const wage=team.reduce((n,x)=>n+x.m.wage,0);
  const debt=o.debts.reduce((n,x)=>n+x.amount,0);
  const arrears=team.reduce((n,x)=>n+(x.m.arrears||0),debt);
  const asks=team.filter(x=>x.m.ask).length, expiring=team.filter(x=>x.m.end>s.day&&x.m.end-s.day<=42).sort((a,b)=>a.m.end-b.m.end), renewals=expiring.length;
  const oldest=(rows)=>rows.slice().sort((a,b)=>b.day-a.day);
  function budget(){return `<div class="brm-section brm-budget"><div><h3>Fieldwork budget</h3><p>${e(cash(o.spent||0))} of ${e(cash(o.cap))} spent · resets ${e(date(o.from+28))}</p></div><form data-staff-cap><label>28-day cap <select name="cap">${[0,250,750,1500,5000,10000].map(n=>`<option value="${n}" ${n===o.cap?'selected':''}>${n?e(cash(n)):'Pause paid fieldwork'}</option>`).join('')}</select></label><button>Save</button></form></div>`;}
  function training(){
    const {coach,review}=control,focusControl=individualTrainingControl(s,o);
    const booking=(s.plans||[]).filter(p=>p.kind==='training'&&p.due>s.day).sort((a,b)=>a.due-b.due)[0];
    const effective=control.active?`${coach.name} · ${control.role}`:coach?'Manager controls scheduling while the coach is unavailable':control.owner==='manager'?'Manager controls scheduling':'Manager controls scheduling until a coach is assigned';
    return `<section class="brm-section brm-training"><header><h3>Training schedule</h3>${badge(control.active?'Delegated':'Manual',control.active?'good':'')}</header><p><b>${e(effective)}</b></p>
      <form data-training-owner><label>Planning responsibility <select name="owner"><option value="auto" ${control.owner==='auto'?'selected':''}>Auto · head coach, then assistant</option><option value="manager" ${control.owner==='manager'?'selected':''}>Manager</option>${trainingRoles.map(i=>o.members[i]?`<option value="${i}" ${control.owner===String(i)?'selected':''}>${e(o.members[i].name)} · ${e(roles[i])}</option>`:'').join('')}${!coach&&!['auto','manager'].includes(control.owner)?`<option value="${e(control.owner)}" selected disabled>Previous coach unavailable</option>`:''}</select></label><button>Save</button></form>
      <form data-training-focus-owner><label>Individual development responsibility <select name="owner"><option value="manager" ${focusControl.owner==='manager'?'selected':''}>Manager · set player overrides</option><option value="staff" ${focusControl.owner==='staff'?'selected':''} ${focusControl.available?'':'disabled'}>Development staff · automatic plans</option></select></label><button>Save</button></form><p class="brm-muted">${focusControl.owner==='staff'?'Development staff choose targets for players without a manager override; your per-player choices remain yours.':focusControl.available?'The manager sets individual focuses; “Coach’s choice” leaves that player to the staff’s automatic plan.':'Appoint a Youth Development Coach or Academy Manager to delegate individual plans.'}</p>
      <p class="brm-muted">${booking?`Next practice: <b>${e(date(booking.due))}</b> · booked by ${e(booking.trainingBy?.name||'the manager')}.`:'No practice booked. Coaches review the schedule weekly.'}</p>
      ${review?`<p class="brm-review"><b>${e(date(review.day))} · ${e(review.staff)}</b> ${e(review.text)}${review.due!=null?' '+e(date(review.due))+'.':''}</p>`:''}
    </section>`;
  }
  function overview(){
    const action=[pending.length&&[`${pending.length} player ${pending.length===1?'proposal':'proposals'} to sign`,'pipeline'],arrears&&[`${cash(arrears)} in unpaid wages`,'people'],asks&&[`${asks} pay ${asks===1?'request':'requests'}`,'people'],renewals&&[`${renewals} ${renewals===1?'contract ending':'contracts ending'} within 6 weeks`,'contracts']].filter(Boolean);
    return `<div class="brm-overview"><section class="brm-section brm-queue"><h3>Needs a decision</h3>${action.length?`<ul>${action.map(([text,id])=>`<li><span>${e(text)}</span>${switchTo(id,'Review')}</li>`).join('')}</ul>`:'<p>Nothing waiting for your approval.</p>'}</section>${training()}${budget()}</div>`;
  }
  function performanceFile(m){
    const reviews=m.reviews||[], last=reviews[0];
    const reviewText=last?`${last.delivered} of ${last.target} assignments delivered · ${last.score}% of target`:m.lastReview!=null?`${performance(m).score}% of target`:'No completed review yet';
    return `<div class="brm-performance"><h4>Performance record</h4><p><b>${e(reviewText)}</b>${m.lastReview!=null?' · '+e(date(m.lastReview)):''}</p>
      <p>100% means the agreed target was met. Review scores are capped at 120%.</p>
      ${reviews.length>1?`<details class="brm-earlier-reviews"><summary>Earlier reviews</summary><ul class="brm-feed">${reviews.slice(1).map(r=>`<li><time>${e(date(r.day))}</time><span>${r.delivered}/${r.target} delivered · ${r.score}% of target</span></li>`).join('')}</ul></details>`:''}
      ${m.log?.length?`<details class="brm-recent-assignments"><summary>Recent assignments · ${Math.min(8,m.log.length)}</summary><ul class="brm-feed">${m.log.slice(0,8).map(r=>`<li><div><time>${e(date(r.day))}</time><p>${e(r.text)}</p></div>${badge(r.success?'Delivered':'Not delivered',r.success?'good':'warn')}</li>`).join('')}</ul></details>`:''}</div>`;
  }
  function contracts(){
    const delegate=o.members[rule.owner];
    const options=(values,current,label)=>values.map(v=>`<option value="${v}" ${current===v?'selected':''}>${e(label(v))}</option>`).join('');
    return `<section class="brm-section brm-renewals"><header><h3>Renewal authority</h3>${badge(delegate?'Delegated':'Manager only',delegate?'good':'')}</header>
      <form data-staff-renewal-policy><label>Who can renew<select name="owner"><option value="manager">Manager only</option>${renewalRoles.filter(i=>o.members[i]).map(i=>`<option value="${i}" ${rule.owner===String(i)?'selected':''}>${e(o.members[i].name)} · ${e(roles[i])}</option>`).join('')}</select></label>
      <label>Minimum review score<select name="score">${options(renewalScores,rule.score,v=>v+'% of target')}</select></label>
      <label>Cash reserve<select name="reserve">${options(renewalReserves,rule.reserve,v=>v+' weeks of staff payroll')}</select></label>
      <label>Extension<select name="weeks">${options(renewalTerms,rule.weeks,v=>v+' weeks')}</select></label><button>Save rules</button></form>
      ${!renewalRoles.some(i=>o.members[i])?'<p>Appoint a director of football or contract negotiator to delegate renewals.</p>':''}
      <p>On the next career day, the delegate reviews contracts with 28 days or less left. Extensions keep the current wage. Open pay requests, arrears, self-renewals and cases that don’t meet your rules stay with you. Delegates cannot dismiss anyone.</p>
    </section><section class="brm-section"><h3>Ending within six weeks</h3>${expiring.length?`<ul class="brm-feed">${expiring.map(({i,m,spec})=>{
      const hold=renewalBlock(s,o,i), reason=hold|| (m.end-s.day>28?'Delegation opens with four weeks left.':'Meets the rules for delegated renewal.');
      return `<li><div><b>${e(m.name)} · ${e(spec.name)}</b><p>Ends ${e(date(m.end))} · ${e(cash(m.wage))}/week</p><p>${score(m)} ${e(reason)}</p></div><div class="brm-actions"><button type="button" data-staff-dossier="${i}">View performance</button>${button('staffRenew',i,'Renew 26 weeks')}</div></li>`;
    }).join('')}</ul>`:'<p>No staff contracts are due soon.</p>'}</section>
    <section class="brm-section"><h3>Contract decisions</h3>${o.renewalLog?.length?`<ul class="brm-feed brm-log">${o.renewalLog.slice(0,12).map(r=>`<li><time>${e(date(r.day))}</time><div><b>${e(r.name)} · ${e(r.role)}</b><p>${e(r.text)}</p><small>Recorded by ${e(r.by)}</small></div>${badge(r.status,r.status==='Renewed'?'good':'')}</li>`).join('')}</ul>`:'<p>No decisions recorded yet.</p>'}</section>`;
  }
  function people(){
    if(!current)return `<section class="brm-section"><h3>No staff appointed</h3>${switchTo('recruitment','Hire staff')}</section>`;
    const {i,m,spec}=current,target=m.target||3;
    return `<div class="brm-people"><div class="brm-directory" aria-label="Staff directory">${team.map(x=>`<button type="button" data-staff-focus="${x.i}" aria-pressed="${x===current}"><b>${e(x.m.name)}</b><small>${e(x.spec.name)}${x.m.lastReview!=null?' · '+performance(x.m).score+'% of target':''}</small></button>`).join('')}</div><section class="brm-section brm-dossier"><header><div><small>${e(spec.name)}</small><h3>${e(m.name)}</h3></div>${score(m)}</header>
      <div class="brm-fields"><label>Weekly responsibility <select data-staff-duty="${i}">${spec.duties.map((d,j)=>`<option value="${j}" ${m.duty===j?'selected':''}>${e(d)}</option>`).join('')}</select></label><label>Monthly target <select data-staff-target="${i}">${[2,3,4].map(n=>`<option value="${n}" ${n===target?'selected':''}>${n} delivered assignments</option>`).join('')}</select></label></div>
      <dl class="brm-facts"><div><dt>This review</dt><dd>${m.periodHits||0}/${target} delivered</dd></div><div><dt>Next assignment</dt><dd>${e(date(m.next))}</dd></div><div><dt>Weekly wage</dt><dd>${e(cash(m.wage))}</dd></div><div><dt>Contract ends</dt><dd>${e(date(m.end))}</dd></div></dl>
      ${performanceFile(m)}
      ${m.arrears?`<p>${e(cash(m.arrears))} owed in wages</p>`:''}${m.log?.[0]?`<p class="brm-review"><b>${e(date(m.log[0].day))}</b> ${e(m.log[0].text)}</p>`:''}
      <div class="brm-actions">${m.ask?button('staffRaise',i,'Approve pay rise · '+cash(m.ask),s.fund<m.ask):''}${m.end>s.day&&m.end-s.day<=42?button('staffRenew',i,'Renew 26 weeks'):''}${button('staffDismiss',i,'Dismiss · '+cash(m.wage)+' severance',s.fund<m.wage)}${button('staffReserveRenewal',i,m.managerRenewal?'Allow delegated renewal':'Keep renewal with manager')}</div>${m.managerRenewal?'<p>Only the manager can renew this staff member.</p>':''}
    </section></div>`;
  }
  function recruitment(){
    if(!vacancy)return `<section class="brm-section"><h3>Every role is filled</h3>${switchTo('people','Open staff directory')}</section>`;
    const {spec,i}=vacancy;
    return `<section class="brm-section brm-hire"><label>Open position <select data-staff-role>${[...new Set(vacancies.map(x=>x.spec.group))].map(group=>`<optgroup label="${e(group)}">${vacancies.filter(x=>x.spec.group===group).map(x=>`<option value="${x.i}" ${x.i===i?'selected':''}>${e(x.spec.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>
      <header><div><h3>${e(spec.name)}</h3><p>${e(spec.duties.join(' · '))}</p></div>${badge('2 candidates')}</header>
      <table class="brm-candidates"><thead><tr><th scope="col">Candidate</th><th scope="col">Ability</th><th scope="col">Fee / weekly wage</th><th scope="col"><span class="hc-sr">Appointment</span></th></tr></thead><tbody>${[0,1].map(j=>{const c=candidate(s,i,j);return `<tr><th scope="row">${e(c.name)}</th><td>${c.skill}/100</td><td><b>${e(cash(c.fee))}</b><small>${e(cash(c.wage))}/week</small></td><td>${button('staffHire',i+'|'+j,'Appoint',s.fund<c.fee+c.wage)}</td></tr>`;}).join('')}</tbody></table>
      <p class="brm-muted">The club needs the signing fee plus one week of wages on hand.</p></section>`;
  }
  function pipeline(){return `<section class="brm-section"><h3>Awaiting your signature</h3>${pending.length?'<p>Signing off submits an offer. It does not complete the transfer.</p>':''}${pending.length?`<ul class="brm-feed">${oldest(pending).map(a=>`<li><div><b>${e(a.name)}</b><p>${e(a.pos)} · Fit ${a.grade}/100 · ${e(a.preparedBy)}</p><small>${e(cash(a.fee))} fee · ${e(cash(a.wage))}/week</small></div>${`<div class="brm-actions"><button type="button" data-league-player="${e(a.id)}">Player file</button>${button('staffApprove',a.id,'Sign off',s.fund<a.fee+4*a.wage)}</div>`}</li>`).join('')}</ul>`:'<p>No proposals waiting.</p>'}</section>
    <section class="brm-section"><h3>Scouting reports</h3>${reportStates.length?`<ul class="brm-feed">${oldest(reportStates).slice(0,8).map(r=>`<li><div><b>${e(r.name)}</b><p>${e(r.pos)} · ${e(r.age)} · ${e(r.club)}</p><small>${e(r.scout)} · ${r.grade==null?'Awaiting analysis':e(r.grade)+'/100'}${r.status&&r.status!=='new'?' · '+e(r.status[0].toUpperCase()+r.status.slice(1)):''}</small></div><button type="button" data-league-player="${e(r.id)}">Player file</button></li>`).join('')}</ul>`:'<p>Appoint a scout and set a fieldwork budget to start getting reports.</p>'}</section>${budget()}`;}
  function work(){
    const log=oldest(team.flatMap(x=>(x.m.log||[]).map(row=>({...row,staff:x.m.name,role:x.spec.name})))).slice(0,16);
    return `<section class="brm-section"><h3>Latest work</h3>${control.review?`<p class="brm-review"><b>Training planning · ${e(control.review.staff)}</b> ${e(control.review.text)}</p>`:''}${log.length?`<ul class="brm-feed brm-log">${log.map(r=>`<li><time>${e(date(r.day))}</time><div><b>${e(r.staff)}</b><small>${e(r.role)}</small><p>${e(r.text)}</p></div>${badge(r.success?'Delivered':'Needs follow-up',r.success?'good':'warn')}</li>`).join('')}</ul>`:'<p>No completed staff reports yet.</p>'}</section>`;
  }
  const selected=tabs.find(([id])=>id===view)[1];
  return `<section class="backroom"><header class="brm-title"><small>${e(s.club.name)} / Club operations</small><h1>Backroom &amp; recruitment</h1><dl><div><dt>Staff</dt><dd>${team.length}/${roles.length}</dd></div><div><dt>Weekly payroll</dt><dd>${e(cash(wage))}</dd></div><div><dt>Club funds</dt><dd>${e(cash(s.fund))}</dd></div></dl></header>
    <div class="brm-layout"><nav class="brm-nav" aria-label="Staff views">${tabs.map(([id,label],i)=>`<button type="button" data-staff-tab="${id}" aria-pressed="${view===id}"><small aria-hidden="true">0${i+1}</small><span>${label}</span>${id==='pipeline'&&pending.length?`<b>${pending.length}</b>`:''}</button>`).join('')}</nav><section class="brm-main" aria-label="${selected}"><h2>${selected}</h2>${view==='people'?people():view==='contracts'?contracts():view==='recruitment'?recruitment():view==='pipeline'?pipeline():view==='reports'?work():overview()}</section></div>
  </section>`;
}

const api={read,act,morning,approve,finishDeal,render,performance,assignments,reports,trainingControl,individualTrainingControl,planTraining,reportPanel,roles,specs};g.TLStaffOffice=api;if(typeof module!=='undefined')module.exports=api;})(typeof window==='undefined'?globalThis:window);
