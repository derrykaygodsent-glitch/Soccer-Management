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
  /* No simulated local Ghanaian player is worth GH¢1,000,000: at the game's own rates
     (GH¢15.35 and €1.19 per luma) that ceiling is €77,524, and the Ghana profile stops at €75,000. */
  const ceiling=Math.floor(1000000*C.rate('France')/C.rate('Ghana'));
  assert.ok(ceiling>=75000);
  assert.ok(players.every(p=>p.value>=10000&&p.value<=75000));
  assert.ok(players.every(p=>p.value<=ceiling));
  const anning=W.pool.find(p=>p.marketReference?.url.endsWith('/580330'));
  const future=Y.evolve([anning],'future',2027);
  assert.equal(future.next[0].marketReference,null);
  assert.ok(future.next[0].value<30000);
  assert.ok(future.intake.every(p=>!p.marketReference));
  const abroad=W.pool.find(p=>p.club&&p.home==='England');
  assert.equal(abroad.value,Math.round((D.ROLE_WEIGHTS[abroad.pos](abroad.attrs)/50)**5*1000)*100);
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
