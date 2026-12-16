const test=require('node:test'),a=require('node:assert/strict'),W=require('../src/manager-life'),Work=require('../src/work-life'),District=require('../src/district-life'),Circle=require('../src/district-circle'),FA=require('../src/fa-hearing'),L=require('../src/luma');
const start=id=>{const s=W.create({name:'Ama Mensah',age:30,gender:'Female',nation:'Ghana',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'found'},id);s.cash=100000;return s;};
const advanceTo=(s,day)=>{while(s.day<day)s=W.act(s,'advance');return s;};
const contact=(s,choice,p=s.workLife.people[0])=>W.act(s,'workContact',`${choice}|${p.id}`);

test('civilian shifts build real local trust and revisit the same coworker; an introduction changes district access',()=>{
  let s=start('work-introduction');const trust=District.state(s).trust, energy=District.state(s).energy;
  s=W.act(s,'civilianShift','Ghana|mobile-money');
  a.equal(s.districtLife.trust,trust+1);a.ok(s.districtLife.energy<energy);a.equal(s.workLife.people.length,1);
  const p=s.workLife.people[0];a.match(s.activity,new RegExp(p.name));a.equal(s.workLife.recent[0].trust,1);
  s=contact(s,'connect');a.equal(s.connections.people[0].source,'Met at work');
  a.throws(()=>contact(s,'intro'),/not available/);
  s=W.act(W.act(s,'advance'),'civilianShift','Ghana|mobile-money');
  a.equal(s.workLife.people.length,1);a.equal(s.workLife.people[0].id,p.id);a.equal(s.workLife.people[0].rapport,2);
  s=contact(s,'intro');const due=s.workLife.pending.due;
  a.ok(due>s.day);a.ok(!s.districtLife.contacts.includes('organiser'));
  s=advanceTo(JSON.parse(JSON.stringify(s)),due);a.ok(s.districtLife.contacts.includes('organiser'));
  a.ok(s.mail.some(x=>x.from===p.name&&/supporters’ organiser/.test(x.text)));
  a.ok(Circle.reputation(s).score>=5);
  a.throws(()=>contact(s,'intro'),/not available/);
});

test('personal interest is a separate consensual choice, can decline, and does not overwrite a partner',()=>{
  let met=0, declined=0;
  for(let i=0;i<24&&(!met||!declined);i++){
    let s=start('work-personal-'+i);s=W.act(s,'civilianShift','Ghana|mobile-money');s=contact(s,'connect');
    const original=s;
    s=contact(s,'personal');const again=contact(JSON.parse(JSON.stringify(original)),'personal');
    a.equal(again.activity,s.activity);a.equal(s.household?.partner?.id,again.household?.partner?.id);
    if(s.household?.partner){met++;a.equal(s.household.stage,'Acquaintances');a.equal(s.household.partner.id,s.workLife.people[0].id);}
    else{declined++;a.match(s.activity,/rather keep things professional/);}
    a.throws(()=>contact(s,'personal'),/not available/);
  }
  a.ok(met&&declined);
  let s=start('work-no-overwrite');s=W.act(s,'civilianShift','Ghana|mobile-money');s=contact(s,'connect');
  s.household={partner:{id:'other'},stage:'Married'};a.throws(()=>contact(s,'personal'),/not available/);
});

function courierOffer(){
 let s=start('work-courier');s=W.act(s,'districtTravel','market');s=W.act(s,'districtWait','12');
 s=W.act(s,'districtJob','courier');a.equal(s.workLife.recent[0].trust,-5);a.equal(s.districtLife.trust,-5);
 s=contact(s,'connect');s=contact(s,'intro');s=advanceTo(s,s.workLife.pending.due);
 a.equal(s.workLife.offer.risky,true);return s;
}
test('off-books choices can decline, fund the project, settle early or leave delayed consequences, never silently charging the club',()=>{
 const offer=courierOffer(),o=offer.workLife.offer;
 let rejected=W.act(offer,'workDeal','decline|'+o.id);a.equal(rejected.fund,offer.fund);a.ok(!rejected.workLife.offer);a.ok(!rejected.workLife.deal);
 const accepted=W.act(offer,'workDeal','accept|'+o.id),d=accepted.workLife.deal;
 a.equal(accepted.fund,offer.fund+o.amount);a.equal(accepted.cash,offer.cash);a.equal(d.due,accepted.day+21);
 a.equal(L.personalWealth(accepted).rows.find(([label])=>label==='Work advance owed')[1],-d.owed);
 a.throws(()=>W.act(accepted,'workDeal','accept|'+o.id),/no longer/);
 const paid=W.act(accepted,'workDeal','repay');a.equal(paid.cash,accepted.cash-d.owed);a.equal(paid.fund,accepted.fund);a.equal(paid.workLife.deal.status,'repaid');
 let late=JSON.parse(JSON.stringify(accepted));late.day=d.due-1;
 late=W.act(late,'advance');a.equal(late.workLife.deal.status,'defaulted');a.equal(late.fund,accepted.fund);a.ok(late.districtLife.trust<accepted.districtLife.trust);
 a.match(FA.blockers(late,{name:'Harbour Town',nick:'Tide',emblem:'◆'},W.emblems).join(' '),/off-books funding review/);
 const notices=late.workLife.outcomes.length;Work.morning(late);a.equal(late.workLife.outcomes.length,notices);
 late.cash=d.owed;late=W.act(late,'workDeal','repay');a.equal(late.workLife.deal.status,'repaid');a.equal(late.cash,0);
 const expire={...offer,day:o.until+1};a.throws(()=>W.act(expire,'workDeal','accept|'+o.id),/no longer/);
});

test('pitching the same project instead of asking for an introduction can produce a clean pledge or word of mouth',()=>{
 let yes=0,no=0;
 for(let i=0;i<24&&(!yes||!no);i++){
  let s=start('work-pitch-'+i);s=W.act(s,'civilianShift','Ghana|mobile-money');s=contact(s,'connect');
  s=W.act(W.act(s,'advance'),'civilianShift','Ghana|mobile-money');s=contact(s,'pitch');
  s=advanceTo(s,s.workLife.pending.due);a.ok(!s.districtLife.contacts.includes('organiser'));
  const o=s.workLife.offer;
  if(o){yes++;a.ok(!o.risky);const next=W.act(s,'workDeal','accept|'+o.id);a.equal(next.fund,s.fund+o.amount);a.equal(next.cash,s.cash);a.ok(!next.workLife.deal);}
  else{no++;a.equal(s.connections.credibility,1);}
 }
 a.ok(yes&&no);
});
