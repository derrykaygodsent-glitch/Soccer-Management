const test=require('node:test'), a=require('node:assert/strict');
const W=require('../src/manager-life'), O=require('../src/staff-office'), R=require('../src/team-dynamics');
function career(id){
  const s=W.create({name:'Ama Mensah',age:30,gender:'Female',nation:'Ghana',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'found'},id);
  s.club={name:'Asante Kotoko',owner:false,appointed:0};
  s.fund=500000;s.roster=W.pool.filter(p=>p.club===s.club.name).map(p=>p.id);
  return s;
}
const hire=(s,role,level=1)=>O.act(s,'staffHire',`${role}|${level}`);
const sessions=s=>s.plans.filter(p=>p.kind==='training');

test('auto prefers an available head coach; an explicit unavailable role falls back to the manager',()=>{
  const s=career('owner');
  a.equal(O.trainingControl(s).active,false);
  hire(s,0);a.equal(O.trainingControl(s).role,'Assistant coach');
  hire(s,3);a.equal(O.trainingControl(s).role,'Head coach');
  s.club.staffOffice.members[3].arrears=1;
  a.equal(O.trainingControl(s).role,'Assistant coach');
  O.act(s,'staffTrainingOwner','3');a.equal(O.trainingControl(s).active,false);
  a.throws(()=>O.act(s,'staffTrainingOwner','5'),/appointed coach/);
});

test('reviews protect recovery and fixture days, persist who booked practice, and do not duplicate it',()=>{
  const s=career('recovery');hire(s,3);
  s.day=7;
  const team=W.pool.filter(p=>s.roster.includes(p.id));
  s.dressing={club:s.club.name,people:Object.fromEntries(team.map(p=>[p.id,{...R.state(s,p),fitness:60}])),ties:{},diary:[]};
  const office=s.club.staffOffice;
  O.planTraining(s,team,office,[9,12]);
  a.equal(sessions(s).length,1);
  a.equal(sessions(s)[0].due,14);
  a.match(office.trainingReview.text,/recovery/);
  const saved=JSON.parse(JSON.stringify(s));
  a.equal(O.trainingControl(saved).review.staff,sessions(saved)[0].trainingBy.name);
  saved.day=14;
  O.planTraining(saved,team,saved.club.staffOffice,[]);
  a.equal(sessions(saved).length,1);
  a.match(saved.club.staffOffice.trainingReview.text,/already on the calendar/);
});

test('a congested week records a skip; the manager can take over and book a real date',()=>{
  let s=career('congested');hire(s,3);s.day=7;
  O.planTraining(s,W.pool,s.club.staffOffice,[9,12,14]);
  a.equal(sessions(s).length,0);
  a.match(O.trainingControl(s).review.text,/no suitable day/);
  a.throws(()=>W.act(s,'train',10),/Take control/);
  s=W.act(s,'staffTrainingOwner','manager');
  a.match(O.trainingControl(s).review.text,/no suitable day/);
  a.throws(()=>W.act(s,'train',15),/next seven days/);
  s=W.act(s,'train',10);
  a.deepEqual(sessions(s),[{kind:'training',id:'Team practice',due:10}]);
  a.throws(()=>W.act(s,'train',11),/finish the planned session/);
});

test('recruiting an advanced development coach improves attributes one assignment sooner',()=>{
  const run=level=>{
    const s=career('development-'+level);
    const player={...W.pool.find(p=>p.club===s.club.name),age:18};
    s.roster=[player.id];hire(s,7,level);
    for(const day of [7,14,21]){s.day=day;O.morning(s,[player]);}
    return s.playerGrowth?.[player.id]?.attrs||{};
  };
  a.deepEqual(run(0),{});
  a.equal(Object.values(run(1)).reduce((sum,n)=>sum+n,0),1);
});


test('advancing through the date runs one delegated session and keeps the booking attribution',()=>{
  let s=career('delivery');hire(s,3);
  O.morning(s,W.pool);
  const booking=sessions(s)[0];
  a.ok(booking?.trainingBy?.name);
  while(s.day<booking.due)s=W.act(s,'advance');
  a.equal(s.trained,booking.due);
  a.deepEqual(s.planHistory.filter(p=>p.kind==='training'),[booking]);
  a.equal(sessions(s).length,0);
  a.equal(s.dressing.workload[s.roster[0]].sessions,1);
});
