const test=require('node:test'),a=require('node:assert/strict'),O=require('../src/staff-office');
const start=()=>({id:'renewals',club:{name:'Kay FC'},profile:{nation:'Ghana',name:'Ama Mensah'},staff:[],fund:500000,cash:123,day:0,roster:[],mail:[],plans:[]});
const hire=(s,i)=>O.act(s,'staffHire',`${i}|0`);
const office=s=>s.club.staffOffice;
function setup(){
  const s=start();[3,7,12].forEach(i=>hire(s,i));
  s.day=154;
  for(const m of Object.values(office(s).members))Object.assign(m,{lastReview:140,grade:100,next:160});
  return s;
}
const defaults={owner:12,score:100,reserve:8,weeks:13};
const policy=(s,v={})=>O.act(s,'staffRenewalPolicy',{...defaults,...v});

test('renewal is opt-in, saved across reload, current wage only and attributed to the delegate',()=>{
  let s=setup();const end=office(s).members[3].end,wage=office(s).members[3].wage,fund=s.fund;
  O.morning(s,[]);a.equal(office(s).members[3].end,end);
  policy(s);s=JSON.parse(JSON.stringify(s));O.morning(s,[]);
  a.equal(office(s).members[3].end,end+91);
  a.equal(office(s).members[3].wage,wage);
  a.equal(s.fund,fund);a.equal(s.cash,123);
  a.equal(office(s).members[12].end,end,'no self-renewal');
  const log=office(s).renewalLog;
  a.ok(log.some(r=>r.status==='Renewed'&&r.role==='Head coach'&&r.by===office(s).members[12].name));
  a.ok(log.some(r=>/own contract/.test(r.text)));
  O.morning(s,[]);a.equal(office(s).renewalLog.length,3,'no repeated decisions overnight');
});

test('guardrails defer low or missing reviews, pay requests, reserve shortfalls and manager-only staff',()=>{
  const checks=[
    [(_s,m)=>m.grade=75,/rating is below/],
    [(_s,m)=>m.lastReview=100,/No recent completed/],
    [(_s,m)=>m.ask=m.wage+1,/pay request/],
    [(s)=>s.fund=200,/do not cover/],
    [(_s,m)=>m.arrears=1,/owes staff wages/],
    [(s)=>O.act(s,'staffReserveRenewal','3'),/Reserved for the manager/],
    [(s)=>office(s).members[12].arrears=1,/delegate is unavailable/],
  ];
  for(const [alter,reason] of checks){
    const s=setup();policy(s);const m=office(s).members[3],end=m.end;
    alter(s,m);O.morning(s,[]);a.equal(m.end,end);a.ok(office(s).renewalLog.some(r=>r.role==='Head coach'&&reason.test(r.text)));
    a.ok(s.staff.includes('Head coach'),'a hold does not dismiss a staff member');
  }
});

test('manager can override a hold; expiry and dismissal are logged; a replacement has no inherited authority',()=>{
  const s=setup();policy(s);
  O.act(s,'staffReserveRenewal','3');O.morning(s,[]);
  O.act(s,'staffRenew','3');a.equal(office(s).members[3].end,364);
  a.ok(office(s).renewalLog.some(r=>r.by==='Ama Mensah'&&r.status==='Renewed'));
  O.act(s,'staffDismiss','12');a.equal(office(s).renewalPolicy.owner,'manager');
  hire(s,12);a.equal(office(s).renewalPolicy.owner,'manager');
  a.throws(()=>policy(s,{owner:3}),/appointed delegate/);
  a.throws(()=>policy(s,{weeks:52}),/valid renewal rules/);
  const expiry=office(s).members[7].end;office(s).members[7].next=expiry+1;s.day=expiry;O.morning(s,[]);
  a.ok(office(s).renewalLog.some(r=>r.role==='Youth development coach'&&r.status==='Expired'));
  a.equal(office(s).members[7],undefined);
});

test('actual completed reviews persist their target and delivery totals; blocked work is not delivered',()=>{
  const s=start();hire(s,2);
  for(let day=7;day<=56;day+=7){s.day=day;O.morning(s,[]);}
  const m=office(s).members[2];
  a.deepEqual(m.reviews,[56,28].map(day=>({day,score:0,delivered:0,target:3,assignments:4})));
  a.ok(m.log.every(r=>!r.success&&r.text.includes('blocked')));
});
