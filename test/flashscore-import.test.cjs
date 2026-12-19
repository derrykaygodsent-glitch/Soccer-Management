'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {append,isFlashscore,serialize}=require('../scripts/import-flashscore-squads.cjs');
const capture=require('../data/flashscore-squads/2026-11-25-nigeria.json');
const current=require('../src/data/verified-squads.json');
const V=require('../src/world-version');
const old=()=>{const b=structuredClone(current);delete b.editions[capture.edition];delete b.parents[capture.edition];b.latest=current.parents[capture.edition];return b;};
/* The transfermarkt merge later adds its own values to released editions; the importer's
   contract is that it changes nothing itself, so those are excluded from the comparison. */
const withoutTM=ed=>{const c=structuredClone(ed);for(const rec of Object.values(c)){if(rec&&rec.values)for(const [k,v] of Object.entries(rec.values))if(v.asOf==='2026-12-19')delete rec.values[k];if(rec.values&&!Object.keys(rec.values).length)delete rec.values;}return c;};

test('one Flashscore batch appends exact club IDs without changing released squads',()=>{
  const before=old(),newer=append(capture,before),batch=newer.editions[capture.edition];
  assert.deepEqual(withoutTM(batch),withoutTM(current.editions[capture.edition]));
  assert.deepEqual(JSON.parse(serialize(newer)),newer);
  assert.deepEqual([batch['Niger Tornadoes'].players.length,batch['Kano Pillars'].players.length,batch['Plateau United'].players.length,batch['Ikorodu City'].players.length],[30,27,34,22]);
  assert.ok(Object.keys(before.editions).every(k=>JSON.stringify(newer.editions[k])===JSON.stringify(before.editions[k])));
  assert.equal(V.squadReview({rosterEdition:before.latest},'Kano Pillars'),null);
  assert.ok(batch['Kano Pillars'].players.filter(r=>['fabian-maduabuchi','ahmed-musa'].includes(r[0])).every(r=>r[4]!==null));
  assert.ok(batch['Kano Pillars'].players.filter(r=>['frank-onyebuchi','muttaka-musa'].includes(r[0])).every(r=>r[4]===null));
  assert.deepEqual(newer.marketValues,before.marketValues);
  const julu=batch['Niger Tornadoes'].players.find(r=>r[0]==='derrick-julu');
  assert.equal(julu[5],'Liberia');
  assert.ok(julu[6].some(k=>batch['Niger Tornadoes'].sources[k].endsWith('/liberia/UZzaxY9t/')));
  assert.ok(isFlashscore(batch['Kano Pillars'].values['sikiru-alimi'].url));
  assert.equal(batch['Kano Pillars'].values['sikiru-alimi'].eur,190000);
  assert.equal(batch['Kano Pillars'].values['ahmed-musa'],undefined);
});

test('the importer rejects wrong-season, thin, duplicate or non-Flashscore data',()=>{
  for(const mutate of [b=>b.clubs[0].sourceSeason='2025/26',b=>b.clubs[0].groups.Forwards='',b=>b.clubs[0].groups.Goalkeepers='One|1|23',b=>b.clubs[0].groups.Forwards+='\nJerry Isaac|8|23',b=>b.clubs[0].url='https://flashscore.com.bad.example/team/niger-tornadoes/l2xyIbkT/',b=>b.clubs[1].publicValues[0].url='https://example.org/player/alimi',b=>b.clubs[1].publicValues[0].player='Ahmed Musa (different identity)',b=>b.clubs[1].publicValues.push(b.clubs[1].publicValues[0])]){
    const b=structuredClone(capture);mutate(b);assert.throws(()=>append(b,old()));
  }
  assert.throws(()=>append(capture,current),/new, dated Flashscore edition/);
});

test('only new careers get the Flashscore squads and Alimi value, while unquoted values stay simulated',()=>{
  const W=require('../src/manager-life'),Y=require('../src/season-turnover');
  const profile={name:'Ama Mensah',age:30,gender:'Female',nation:'Nigeria',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'};
  const pinned=W.create(profile,'kano-before-flashscore');pinned.rosterEdition=current.parents[capture.edition];
  const career=W.takeover(pinned,'Kano Pillars'),saved=structuredClone(career);
  const latest=W.takeover(W.create(profile,'kano-flashscore'),'Kano Pillars');
  assert.equal(latest.roster.length,27);
  const player=name=>W.pool.find(p=>p.club==='Kano Pillars'&&p.name===name);
  const alimi=player('Sikiru Alimi'),musa=player('Ahmed Musa');
  assert.equal(alimi.marketReference.eur,190000);
  assert.equal(alimi.marketReference.checked,capture.checked);
  assert.equal(musa.marketReference.eur,350000);
  assert.match(musa.marketReference.url,/transfermarkt\.com\/ahmed-musa\/profil\/spieler\/168337$/);
  assert.ok(Y.evolve([alimi],'flashscore',2027).next.every(p=>!p.marketReference));
  W.activate(saved);
  assert.equal(saved.rosterEdition,current.parents[capture.edition]);
  for(const key of ['roster','contracts','cash','fund'])assert.deepEqual(saved[key],career[key]);
  assert.equal(player('Sikiru Alimi')?.marketReference,undefined);
});

test('Bendel and Kwara append Flashscore snapshots without changing the prior edition',()=>{
  const batchCapture=require('../data/flashscore-squads/2026-11-25-nigeria-02.json');
  const before=structuredClone(current),edition=batchCapture.edition;
  before.latest=before.parents[edition];delete before.parents[edition];delete before.editions[edition];
  assert.deepEqual(withoutTM(append(batchCapture,before).editions[edition]),withoutTM(current.editions[edition]));
  const old={rosterEdition:before.latest},latest={rosterEdition:edition};
  for(const club of ['Bendel Insurance','Kwara United'])assert.equal(V.squadReview(old,club),null);
  const bendel=V.squadReview(latest,'Bendel Insurance'),kwara=V.squadReview(latest,'Kwara United');
  assert.deepEqual([bendel.players.length,kwara.players.length],[22,24]);
  assert.equal(bendel.values['amas-obasogie'].eur,176000);
  assert.equal(bendel.values['chisom-chikatara'],undefined);
  assert.ok(bendel.players.filter(r=>['amas-obasogie','joshua-baba'].includes(r[0])).every(r=>r[4]===null));
  assert.equal(kwara.players.find(r=>r[0]==='suraj-ayeleso')[4],1);
  assert.ok(!kwara.players.some(r=>['junior-aimufua','ibrahim-yahaya'].includes(r[0])));
  const W=require('../src/manager-life');
  const profile={name:'Ama Mensah',age:30,gender:'Female',nation:'Nigeria',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'};
  const pinned=W.create(profile,'bendel-before-latest');Object.assign(pinned,old);
  const save=W.takeover(pinned,'Bendel Insurance'),reopened=structuredClone(save);
  W.takeover(W.create(profile,'bendel-flashscore'),'Bendel Insurance');
  assert.equal(W.pool.find(p=>p.name==='Amas Obasogie'&&p.club==='Bendel Insurance').marketReference.eur,176000);
  assert.deepEqual(W.pool.filter(p=>p.name==='Junior Aimufua').map(p=>p.club),['Rivers United']);
  W.activate(reopened);
  for(const key of ['roster','contracts','cash','fund'])assert.deepEqual(reopened[key],save[key]);
  assert.ok(!W.pool.some(p=>p.club==='Bendel Insurance'&&p.marketReference?.eur===176000));
});
