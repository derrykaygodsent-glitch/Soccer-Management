'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const W=require('../src/manager-life'), V=require('../src/world-version'), data=require('../src/data'), snapshot=require('../src/world-players.json');
const roster=require('../src/data/verified-squads.json');
const overlayCountries=require('../src/world-atlas').allCountries;
const {isFlashscore,isLaLigaSquad,isSerieASquad,isBundesligaSquad}=require('../scripts/import-flashscore-squads.cjs');
const profile={name:'Ama Mensah',age:30,gender:'Female',nation:'Ghana',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'};

test('reviewed editions match the atlas and preserve sources, identity and unique shirts',()=>{
  assert.ok(roster.editions[roster.latest]);
  for(const [edition,clubs] of Object.entries(roster.editions)){
    const rows=V.verifiedRows(edition,snapshot,data);
    assert.equal(new Set(rows.map(r=>r[0])).size,rows.length);
    for(const [name,club] of Object.entries(clubs)){
      const country=overlayCountries.filter(n=>n.name===club.nation);
      assert.ok(country.some(c=>c.members.some(m=>m.name===name&&m.id===club.clubId)));
      assert.match(club.checked,/^\d{4}-\d{2}-\d{2}$/);
      assert.ok(edition.startsWith(club.checked));
      if(club.method==='flashscore'){
        assert.equal(club.coverage,'listed-players');
        assert.ok(isFlashscore(club.sources.squad));
        assert.ok(Object.values(club.sources).every(isFlashscore));
      }else if(club.method==='laliga'){
        assert.equal(club.coverage,'listed-players');
        assert.ok(isLaLigaSquad(club.sources.squad,club.clubId));
      }else if(club.method==='serie-a'){
        assert.equal(club.coverage,'listed-players');
        assert.ok(isSerieASquad(club.sources.squad,club.sources.matchSheet,club.matchDate,club.clubId));
      }else if(club.method==='bundesliga'){
        assert.equal(club.coverage,'listed-players');
        assert.ok(isBundesligaSquad(club.sources.squad,club.sources.matchSheet,club.matchDate,club.clubId));
      }else assert.ok(Object.keys(club.sources).length>=2);
      assert.ok(club.players.length>=18);
      const actual=rows.filter(r=>r[2]===name);
      assert.equal(actual.length,club.players.length,'full replacement, not added to the old squad');
      assert.equal(new Set(actual.map(r=>r[6])).size,actual.length);
      for(const [key,,pos,age,shirt,,sources] of club.players){
        assert.match(key,/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
        assert.ok(typeof data.ROLE_WEIGHTS[pos]==='function');
        assert.ok(age===null||Number.isInteger(age)&&age>=15&&age<=(['flashscore','brasileirao'].includes(club.method)?50:45));
        assert.ok(shirt===null||Number.isInteger(shirt)&&shirt>=1&&shirt<=99);
        assert.ok(sources.length>=1&&sources.every(key=>/^https:\/\//.test(club.sources[key]||'')));
      }
      assert.ok(actual.every(r=>r.slice(7,-1).every(n=>Number.isInteger(n)&&n>=1&&n<=20)&&r.at(-1)===null));
    }
  }
});

test('new careers use the reviewed Medeama squad; old saves preserve their players and contracts',()=>{
  const old=W.create(profile,'old-medeama');delete old.rosterEdition;delete old.worldData;
  const previous=W.takeover(old,'Medeama');
  const oldId=previous.roster.find(id=>W.pool.find(p=>p.id===id)?.name==='Richmond Lamptey');
  assert.ok(oldId&&previous.contracts[oldId]);
  const fresh=W.create(profile,'new-medeama');
  assert.equal(fresh.rosterEdition,roster.latest);
  assert.equal(V.squadReview(fresh,'Medeama').season,'2026/27');
  const next=W.takeover(fresh,'Medeama'), squad=W.pool.filter(p=>p.club==='Medeama');
  assert.equal(squad.length,37);
  assert.equal(next.roster.length,squad.length);
  assert.ok(squad.some(p=>p.name==='Felix Kyei'&&p.pos==='GK'&&p.num===16));
  assert.ok(squad.some(p=>p.name==='Etse Dogli'&&p.pos==='CM'));
  assert.equal(squad.filter(p=>p.name==='Emmanuel Owusu').length,2);
  for(const name of ['Kevin-Prince Boateng','Richmond Lamptey','Ibrahim Tanko','Fuzy Taylor','Salim Adams'])assert.ok(!squad.some(p=>p.name===name),name);
  assert.ok(next.roster.every(id=>next.contracts[id]?.club==='Medeama'));
  W.activate(JSON.parse(JSON.stringify(previous)));
  assert.equal(W.pool.find(p=>p.id===oldId).name,'Richmond Lamptey');
  assert.equal(W.pool.filter(p=>p.club==='Medeama').length,18);
  W.activate(JSON.parse(JSON.stringify(next)));
  assert.equal(W.pool.filter(p=>p.club==='Medeama').length,37);
  assert.ok(!W.pool.some(p=>p.id===oldId));
});

test('new releases inherit earlier reviews without changing the rosters of careers already saved',()=>{
  const old=W.create(profile,'ghana-first-batch');old.rosterEdition='2026-11-25';delete old.worldData;
  const v1=W.takeover(old,'Asante Kotoko');
  const oldPool=W.pool.filter(p=>p.club==='Asante Kotoko');
  assert.equal(oldPool.length,18);
  assert.ok(oldPool.every(p=>v1.contracts[p.id]));
  assert.deepEqual(V.reviewedClubs(old.rosterEdition),['Medeama']);
  const edition=V.rosterEdition();
  assert.ok(V.reviewedClubs(edition).includes('Medeama'));
  const batch=roster.editions['2026-11-25-ghana-02'];
  for(const [name,player,excluded] of [['Asante Kotoko','Aziz Haruna Dari','Victor Eletu'],['Hearts of Oak','Benjamin Asare','David Oppong Afrane'],['Aduana Stars','Stephen Amankona','Richard Afriyie']]){
    const s=W.takeover(W.create(profile,`ghana-new-${name}`),name);
    const pool=W.pool.filter(p=>p.club===name);
    assert.equal(pool.length,batch[name].players.length);
    assert.equal(s.roster.length,pool.length);
    assert.ok(pool.some(p=>p.name===player));
    assert.ok(!pool.some(p=>p.name===excluded));
  }
  assert.deepEqual(W.pool.filter(p=>p.name==='Ibrahim Danlad').map(p=>p.club),['Asante Kotoko']);
  const legacyCopy=batch['Asante Kotoko'].excludeLegacyIds[0];
  W.activate(JSON.parse(JSON.stringify(v1)));
  assert.ok(W.pool.some(p=>p.id===legacyCopy&&p.name==='Ibrahim Danlad'));
  assert.deepEqual(W.pool.filter(p=>p.club==='Asante Kotoko').map(p=>p.id),oldPool.map(p=>p.id));
});

test('Ghana batch three assigns the same real players to the right club without merging namesakes',()=>{
  const fresh=W.create(profile,'ghana-third');W.activate(fresh);
  const actual=name=>W.pool.filter(p=>p.name===name).map(p=>p.club);
  assert.deepEqual(actual('David Oppong Afrane'),['Bechem United']);
  assert.deepEqual(actual('John Antwi'),['Hearts of Oak']);
  assert.deepEqual(actual('Emmanuel Mamah'),['Asante Kotoko']);
  assert.deepEqual(actual('Kwame Opoku'),['Bibiani Gold Stars']);
  assert.deepEqual(actual('Augustine Boakye'),['Berekum Chelsea']);
  assert.deepEqual(actual('Emmanuel Kobi').sort(),['Bechem United','Bibiani Gold Stars']);
  const old=W.create(profile,'ghana-second');old.rosterEdition='2026-11-25-ghana-02';delete old.worldData;
  W.activate(old);
  assert.equal(V.squadReview(old,'Bechem United'),null);
  assert.equal(W.pool.filter(p=>p.club==='Bechem United').length,18);
  W.activate(fresh);
  assert.equal(W.pool.filter(p=>p.club==='Bechem United').length,38);
});

test('a later review moves Prince Opoku Agyemang without rewriting the prior Karela release',()=>{
  const old=W.create(profile,'karela-third-release');old.rosterEdition='2026-11-25-ghana-03';delete old.worldData;
  W.activate(old);
  const previousId=W.pool.find(p=>p.club==='Karela United'&&p.name==='Prince Opoku Agyemang')?.id;
  assert.ok(previousId);
  const fresh=W.create(profile,'karela-fourth-release');W.activate(fresh);
  assert.deepEqual(W.pool.filter(p=>p.name==='Prince Opoku Agyemang').map(p=>p.club),['Basake Holy Stars']);
  W.activate(old);
  assert.ok(W.pool.some(p=>p.id===previousId&&p.club==='Karela United'));
});

test('roster blockers identify real atlas slots and remain outside the reviewed catalogue',()=>{
  const gaps=require('../src/data/squad-review-gaps.json');
  for(const [clubId,gap] of Object.entries(gaps)){
    const club=W.atlas.countries.flatMap(c=>c.members).find(c=>c.id===clubId);
    assert.ok(club);
    if(gap.status==='flashscore-squad-gap')assert.ok(gap.sources.length&&gap.sources.every(isFlashscore));
    else assert.ok(gap.sources.length>=2&&gap.sources.every(url=>url.startsWith('https://')));
    assert.ok(!V.reviewedClubs(V.rosterEdition()).includes(club.name));
  }
});

test('Nigeria batch two resolves transfers between clubs without moving earlier saves',()=>{
  const next=W.create({...profile,nation:'Nigeria'},'nigeria-02');W.activate(next);
  const squad=club=>W.pool.filter(p=>p.club===club),assigned=name=>W.pool.filter(p=>p.name===name).map(p=>p.club);
  assert.equal(squad('Rangers International').length,35);
  assert.equal(squad('Rivers United').length,34);
  assert.equal(squad('Shooting Stars').length,37);
  assert.deepEqual(assigned('Taofeek Otaniyi'),['Shooting Stars']);
  const moussafirou=squad('Shooting Stars').find(p=>p.name==='Amadou Moussafirou');
  assert.deepEqual([moussafirou.nation,moussafirou.home,moussafirou.pos],['Benin','Nigeria','DC']);
  assert.deepEqual(assigned('Ekene Awazie'),['Rivers United']);
  assert.deepEqual(assigned('James Ekebuike'),['Enyimba']);
  assert.deepEqual(assigned('Garando Tekena'),['Enyimba']);
  assert.equal(squad('Rangers International').filter(p=>/Chimezie/.test(p.name)).length,1);
  assert.ok(squad('Rivers United').some(p=>p.name==='Temple Thankgod'&&p.num===27));
  assert.ok(!squad('Rivers United').some(p=>['Temple Emekayi','Aniekeme Okon','Osagie Onisodumeya','Ibrahim Pius','Wisdom Samuel'].includes(p.name)));
  const old={...next,rosterEdition:'2026-11-25-nigeria-01'};
  W.activate(old);
  assert.equal(V.squadReview(old,'Rivers United'),null);
  assert.equal(squad('Rivers United').length,18);
  assert.equal(squad('Enyimba').length,38);
});
