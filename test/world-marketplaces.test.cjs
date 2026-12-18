'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const W=require('../src/manager-life'),J=require('../src/civilian-jobs'),M=require('../src/asset-market'),C=require('../src/currency'),L=require('../src/luma'),D=require('../src/district-life');
const career=(nation='Ghana')=>W.create({name:'Ama Mensah',age:30,gender:'Female',nation,job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'found'},'world-economy');

test('all playable countries have unique jobs, positive local rates and clearly labelled benchmarks',()=>{
  a.equal(C.nations.length,20);
  for(const nation of C.nations){
    const rows=J.listings(nation);
    a.ok(rows.length>=190,nation);
    a.equal(new Set(rows.map(r=>r.offerId)).size,rows.length);
    a.ok(rows.every(j=>j.hour>0&&Number.isFinite(j.hour)&&j.source.startsWith('https://')&&j.detail),nation);
  }
  const cashier=J.listings('United States').find(r=>r.id==='41-2011');
  a.equal(cashier.hour,14.99);
  a.match(cashier.label,/Published US/);
  a.equal(C.local(cashier.hour,'United States',2),'$14.99');
  a.match(J.listings('Ghana').find(r=>r.offerId==='41-2011').label,/Net benchmark/);
  a.match(J.listings('Japan').find(r=>r.offerId==='41-2011').label,/Modelled/);
  a.equal(C.local(12.31,'France',2),'€12.31');
});

test('civilian shift checks locality, travel, diary, experience and prevents duplicate settlement',()=>{
  const s=career(), row=J.listings('Ghana')[0];s.cash=1000;s.fund=99;
  const key='Ghana|'+row.offerId;
  a.throws(()=>W.act(s,'civilianShift','England|41-2011'),/current country/);
  a.throws(()=>W.act({...s,appointments:[{day:s.day,hour:10,id:'jobs'}]},'civilianShift',key),/diary booking/);
  a.throws(()=>W.act(s,'civilianShift','Ghana|15-1252'),/hours in this sector/);
  const before=D.state(s), q=J.quote(s,row), shift=W.act(s,'civilianShift',key);
  const micro=Math.round(row.hour*row.hours/C.rate('Ghana')*10000), whole=Math.floor(micro/10000);
  a.equal(shift.cash,s.cash-q.trip.fare+whole);
  a.equal(shift.fund,s.fund);
  a.equal(shift.civilianWork.carry,micro%10000);
  a.equal(shift.districtLife.hour,q.end);
  a.equal(shift.districtLife.energy,before.energy-q.energy);
  a.equal(shift.districtLife.place,row.place);
  a.equal(shift.civilianWork.hours[row.sector],row.hours);
  a.throws(()=>W.act(JSON.parse(JSON.stringify(shift)),'civilianShift',key),/already worked/);
  a.equal(shift.lumaJournal[0].label,'Civilian shift earnings');
});

test('regular civilian offers are distinct from club offers and preserve the agreed hourly rate',()=>{
  let s=career('England');s.cash=1000;
  s=W.act(s,'civilianApply','England|41-2011');
  a.throws(()=>W.act(s,'civilianAccept'),/no ready/);
  a.ok(!s.jobApplications?.length);
  const rate=s.civilianWork.application.hour;
  s=W.act(W.act(s,'advance'),'advance');
  a.equal(s.mail.filter(r=>r.from==='Civilian job market').length,1);
  s=W.act(s,'civilianAccept');a.equal(s.civilianWork.post.hour,rate);
  a.equal(s.club,null);
  s=W.act(s,'civilianShift','England|41-2011');
  a.equal(s.civilianWork.history[0].hour,rate);
  s=W.act(s,'civilianLeave');a.ok(!s.civilianWork.post);
});

test('assets use positive wallet quotes in all markets, allow repeat and overseas purchases, and preserve cost basis',()=>{
  for(const nation of C.nations){
    const list=M.catalog(nation);
    a.ok(list.length>=117);
    a.equal(new Set(list.map(o=>o.id)).size,list.length);
    a.ok(list.every(o=>Number.isSafeInteger(o.price)&&o.price>0&&o.source));
  }
  const uk=M.catalog('England').find(r=>r.id==='studio'), gh=M.catalog('Ghana').find(r=>r.id==='studio');
  a.notEqual(uk.price,gh.price);a.equal(gh.price,Math.round(26000/C.rate('Ghana')*30*.78));
  let s=career();s.cash=0;s.fund=1000000;
  a.throws(()=>W.act(s,'assetBuy','Ghana|studio'),/personal wallet/);
  a.throws(()=>W.act(s,'assetBuy','Ghana|bogus'),/not listed/);
  s.cash=gh.price*2+uk.price;
  const original=s.cash;
  s=W.act(s,'assetBuy','Ghana|studio');s=W.act(s,'assetBuy','Ghana|studio');s=W.act(s,'assetBuy','England|studio');
  a.equal(s.fund,1000000);a.equal(s.cash,0);
  const [foreign,local,other]=M.holdings(JSON.parse(JSON.stringify(s)));
  a.equal(new Set([foreign.key,local.key,other.key]).size,3);
  a.equal(L.personalWealth(s).total,M.value(foreign)+M.value(local)+M.value(other));
  a.equal(original,foreign.cost+local.cost+other.cost);
  a.throws(()=>W.act(s,'assetMoveIn',foreign.key),/live in this country/);
  s=W.act(s,'assetMoveIn',local.key);
  a.equal(M.home(s).key,local.key);
  s=W.act(s,'assetSell',local.key);a.equal(s.cash,M.value(local));a.equal(s.familyLife.home,'cousin');
  a.throws(()=>W.act(s,'assetSell',local.key),/do not own/);
});

test('purchased vehicle changes district travel and investments settle once',()=>{
  let s=career();s.cash=1000000;const check=s.fund;
  s=W.act(s,'assetBuy','Ghana|ghana-cross-used');
  s=W.act(s,'assetDrive',M.holdings(s)[0].key);
  a.equal(D.route(s,'office').hours,1);
  s=W.act(s,'assetDrive',M.holdings(s)[0].key);
  a.equal(D.route(s,'office').hours,2);
  s=W.act(s,'assetBuy','Ghana|bill-4-week-1000');
  const bill=M.holdings(s)[0];
  a.throws(()=>W.act(s,'assetSell',bill.key),/maturity/);
  s.day=bill.due;const cash=s.cash;
  M.morning(s);M.morning(s);
  a.equal(s.cash,cash+bill.maturity);a.equal(s.fund,check);
  a.ok(!M.holdings(s).some(a=>a.key===bill.key));
});

test('bicycles, weekly businesses and assets remain usable when retired without civilian work',()=>{
  let s=career();s.cash=1000000;
  s=W.act(s,'civilianApply','Ghana|mobile-money');
  s=W.act(s,'careerRetire');
  a.ok(!s.civilianWork.application);
  a.throws(()=>W.act(s,'civilianShift','Ghana|mobile-money'),/retired/);
  s=W.act(s,'assetBuy','Ghana|marlin5');
  s=W.act(s,'assetDrive',M.holdings(s)[0].key);
  a.deepEqual(D.route(s,'office'),{hours:1,fare:0,energy:5});
  s=W.act(s,'assetBuy','Ghana|cafe');
  const business=M.holdings(s)[0];s.day=business.next;
  const cash=s.cash;
  M.morning(s);
  a.equal(business.next,s.day+7);
  a.equal(s.cash,cash+business.earned);
  M.morning(s);a.equal(s.cash,cash+business.earned);
});

test('founder relocation keeps foreign ownership but clears local use and pending posts',()=>{
  let s=career();s.cash=1000000;
  s=W.act(s,'assetBuy','Ghana|studio');s=W.act(s,'assetMoveIn',M.holdings(s)[0].key);
  s=W.act(s,'assetBuy','Ghana|marlin5');s=W.act(s,'assetDrive',M.holdings(s)[0].key);
  s=W.act(s,'civilianApply','Ghana|mobile-money');
  s.founderTravel={from:'Ghana',to:'England',status:'travelling'};
  require('../src/founder-travel').settle(s,{kind:'founderArrive',id:'England'});
  a.equal(s.profile.nation,'England');a.equal(M.holdings(s).length,2);
  a.ok(!M.home(s)&&!M.activeVehicle(s)&&!s.civilianWork.application);
  a.equal(s.familyLife.home,'studio');
  a.ok(s.plans.some(p=>p.kind==='homeRent'));
});
