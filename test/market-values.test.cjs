'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../src/manager-life'),V=require('../src/world-version'),C=require('../src/currency'),D=require('../src/data'),Y=require('../src/season-turnover');
const {marketValues}=require('../src/data/verified-squads.json');
const profile={name:'Ama Mensah',age:30,gender:'Female',nation:'Ghana',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'};

test('a sourced value is kept exactly as the source records it, with identity and provenance',()=>{
  W.activate(W.create(profile,'sourced-values'));
  const player=(club,name)=>W.pool.find(p=>p.club===club&&p.name===name);
  const anning=player('Bechem United','Emmanuel Anning');
  assert.equal(anning.value,25000);
  assert.equal(C.euro(anning.value),'€25,000');
  assert.equal(anning.marketReference.asOf,'2026-06-18');
  assert.match(anning.marketReference.url,/spieler\/580330$/);
  for(const [club,name,eur] of [['Medeama','Felix Kyei',100000],['Hearts of Oak','Benjamin Asare',200000],['Young Apostles','Dacosta Antwi',300000]]) {
    const p=player(club,name);assert.equal(p?.marketReference?.eur,eur,`${club}: ${name}`);
    assert.equal(p.value,eur,`${club}: ${name} keeps the recorded figure`);
  }
  for(const [id,[eur,source,date]] of Object.entries(marketValues.players)) {
    const [club,slug]=id.split(':');
    const p=W.pool.find(p=>p.id===`m1:${club}:verified:${slug}`);
    assert.equal(p?.marketReference?.eur,eur,id);
    assert.equal(p.value,eur,id);
    assert.equal(p.marketReference.asOf,date);
    assert.match(marketValues.sources[source],/^https:\/\/www\.transfermarkt\.com\//);
  }
});

test('unquoted Ghana players are bounded simulations, and season changes do not inherit quotes',()=>{
  W.activate(W.create(profile,'simulated-values'));
  const players=W.pool.filter(p=>p.club&&p.home==='Ghana'&&!p.marketReference);
  assert.ok(players.length>200);
  /* Simulated values are bounded by the Ghana profile's own arithmetic — there is no
     separate Ghanaian ceiling; sourced quotes above it are kept exactly as recorded. */
  assert.ok(players.every(p=>p.value>=10000&&p.value<=100000));
  const anning=W.pool.find(p=>p.marketReference?.url.endsWith('/580330'));
  const future=Y.evolve([anning],'future',2027);
  assert.equal(future.next[0].marketReference,null);
  assert.ok(future.next[0].value<30000);
  assert.ok(future.intake.every(p=>!p.marketReference));
  /* Every generated player — the regen, the graduates — carries an overall read off his own
     fresh attributes, never the one the man before him wore. */
  assert.equal(future.next[0].ovr,D.overall(future.next[0].pos,future.next[0].attrs));
  assert.ok(future.intake.every(p=>p.ovr===D.overall(p.pos,p.attrs)),'graduates are rated from their attributes');
  assert.ok(future.intake.every(p=>p.value>0),'every graduate carries a value');
  const abroad=W.pool.find(p=>p.club&&!p.marketReference&&!Object.hasOwn(marketValues.profiles,p.home));
  assert.ok(abroad,'an unquoted player outside the profiled nations still exists');
  assert.equal(abroad.value,Math.round((D.ROLE_WEIGHTS[abroad.pos](abroad.attrs)/50)**5*1000)*100);
});

test('Every league prices its unquoted players from its own recorded market figures',()=>{
  W.activate(W.create(profile,'profiled-values'));
  const {profiles}=marketValues;
  /* The two hand-authored profiles are left exactly as they were written. */
  assert.deepEqual(profiles.Ghana,{source:'league',baselineEur:40000,minEur:10000});
  assert.deepEqual(profiles.Nigeria,{source:'npfl',baselineEur:35000,minEur:10000,maxEur:100000});
  /* Every other reviewed league carries the median and the cheapest figure its own
     sources record — the same numbers, never converted, never invented. */
  const derived={
    Argentina:[500000,10000], Brazil:[1500000,50000], Colombia:[250000,25000],
    Egypt:[150000,25000], England:[20000000,50000], France:[4000000,50000],
    Germany:[4500000,100000], Italy:[6000000,50000], Japan:[400000,25000],
    Mexico:[1300000,25000], Netherlands:[1000000,25000], Poland:[400000,25000],
    Portugal:[1000000,50000], 'Saudi Arabia':[350000,10000], Spain:[4500000,100000],
    Turkey:[1500000,25000], 'United States':[1000000,25000],
  };
  assert.deepEqual(Object.keys(profiles).sort(),['Ghana','Nigeria',...Object.keys(derived)].sort(),'one profile per reviewed league');
  for(const [nation,[baselineEur,minEur]] of Object.entries(derived)){
    assert.equal(profiles[nation].baselineEur,baselineEur,`${nation} baseline`);
    assert.equal(profiles[nation].minEur,minEur,`${nation} floor`);
  }
  /* An unquoted player in a profiled league is priced by his league, his own ability and age. */
  const p=W.pool.find(p=>p.club&&p.home==='England'&&!p.marketReference);
  assert.ok(p,'an unquoted English player exists');
  const ability=D.ROLE_WEIGHTS[p.pos](p.attrs);
  const ageFactor=p.age<19?.7:p.age>30?Math.max(.45,1-(p.age-30)*.1):1;
  const roleFactor=p.pos==='GK'?.85:1;
  assert.equal(p.value,Math.max(50000,Math.round((20000000*(1+(ability-65)*.04)*ageFactor*roleFactor)/5000)*5000));
  assert.equal(p.marketReference,null);
  assert.ok(p.value>=50000&&p.value<=50000000,'inside the league\'s recorded range');
});

test('reopening a pinned career leaves balance, roster and signed wage and release terms intact',()=>{
  const s=W.create(profile,'saved-values');s.rosterEdition='2026-11-25-ghana-04';delete s.worldData;
  const old=W.takeover(s,'Bechem United');
  const id=old.roster.find(id=>W.pool.find(p=>p.id===id)?.marketReference?.url.endsWith('/580330'));
  assert.ok(id&&old.contracts[id]);
  old.contracts[id].release=91000;
  const reopened=structuredClone(old);
  W.activate(reopened);
  assert.deepEqual(reopened.contracts,old.contracts);
  assert.deepEqual(reopened.roster,old.roster);
  assert.equal(reopened.fund,old.fund);
  assert.equal(reopened.cash,old.cash);
  assert.equal(V.squadReview(reopened,'Bechem United').players.length,37);
  assert.equal(W.pool.find(p=>p.id===id).value,25000);
});

test('Nigeria squad references use the club currency and do not treat an unquoted player as free',()=>{
  W.activate(W.create({...profile,nation:'Nigeria'},'nigeria-values'));
  const player=name=>W.pool.find(p=>p.name===name);
  const oputa=player('Chibueze Oputa'), thankgod=player('Temple Thankgod');
  assert.equal(oputa.marketReference.eur,175000);
  assert.equal(oputa.value,175000);
  assert.equal(C.euro(oputa.value),'€175,000');
  assert.equal(player('Ekene Awazie').marketReference.eur,25000);
  assert.equal(player('Taofeek Otaniyi').marketReference.eur,175000);
  assert.equal(thankgod.marketReference,null);
  assert.ok(thankgod.value>0);
});
