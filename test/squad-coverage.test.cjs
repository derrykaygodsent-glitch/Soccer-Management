'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {coverage}=require('../scripts/squad-coverage.cjs');
const {isFlashscore,append}=require('../scripts/import-flashscore-squads.cjs');
const {execFileSync}=require('node:child_process');
const V=require('../src/world-version');
const catalogue=require('../src/data/verified-squads.json');
const egypt=require('../data/flashscore-squads/2026-11-25-egypt.json');

/* The transfermarkt merge adds its own values to released editions; importer-replay
   comparisons concern the import only, so those later values are excluded. */
function withoutTM(x){
  const c=structuredClone(x);
  const strip=rec=>{if(rec&&rec.values){for(const [k,v] of Object.entries(rec.values))if(v.asOf==='2026-12-19')delete rec.values[k];if(!Object.keys(rec.values).length)delete rec.values;}};
  if(c.editions)for(const ed of Object.values(c.editions))for(const rec of Object.values(ed||{}))strip(rec);
  else for(const rec of Object.values(c||{}))strip(rec);
  return c;
}
function catalogueAt(edition){
  const pinned=structuredClone(catalogue);
  while(pinned.latest!==edition){
    const child=pinned.latest;
    assert.ok(pinned.parents[child],`Missing catalogue ancestor ${edition}`);
    pinned.latest=pinned.parents[child];
    delete pinned.parents[child];
    delete pinned.editions[child];
  }
  return withoutTM(pinned);
}

test('every atlas club is counted exactly once as updated, blocked, or still in the queue',()=>{
  const {summary,countries}=coverage();
  assert.equal(summary.total,378);
  assert.equal(summary.reviewed+summary.documentedBlockers+summary.pendingPass,summary.total);
  assert.equal(summary.reviewed+summary.datedBaseline+summary.needsSource,summary.total);
  for(const row of countries){
    const clubs=[...row.reviewed,...row.blockers.map(x=>x.club),...row.queue.map(x=>x.club)];
    assert.equal(clubs.length,row.total);
    assert.equal(new Set(clubs).size,row.total);
    assert.equal(row.passComplete,!row.queue.length);
  }
});

test('whole-country passes distinguish gaps from squads updated and do not send blockers back to the queue',()=>{
  const edition=egypt.edition;
  for(const [country,updated,blocked] of [['GHA',14,4],['NGA',10,10],['EGY',2,16],['KEN',0,18]]){
    const {countries:[row]}=coverage(edition,country);
    assert.equal(row.passComplete,true);
    assert.deepEqual([row.reviewed.length,row.blockers.length,row.queue.length],[updated,blocked,0]);
    for(const gap of row.blockers){
      assert.ok((gap.flashscorePass?.sources||gap.sources).every(isFlashscore));
    }
  }
  const queue=country=>JSON.parse(execFileSync(process.execPath,['scripts/squad-coverage.cjs',edition,`--country=${country}`,'--queue','--json'],{encoding:'utf8'})).queue;
  assert.deepEqual(queue('ken'),[]);
  const japan=queue('jpn');
  assert.equal(japan.length,1);
  assert.equal(japan[0].code,'JPN');
  assert.equal(japan[0].clubs.length,20);
  assert.throws(()=>coverage('unknown'),/Unknown roster edition/);
  assert.throws(()=>coverage(edition,'XYZ'),/Unknown country code/);
});

test('Egypt batch appends playable snapshots and leaves the preceding careers on their own rosters',()=>{
  const previous=catalogueAt(catalogue.parents[egypt.edition]);
  const imported=append(egypt,previous);
  assert.deepEqual(withoutTM(imported.editions[egypt.edition]),withoutTM(catalogue.editions[egypt.edition]));
  assert.equal(V.squadReview({rosterEdition:previous.latest},'Pyramids FC'),null);
  const state={rosterEdition:egypt.edition};
  const pyramids=V.squadReview(state,'Pyramids FC'),smouha=V.squadReview(state,'Smouha');
  assert.deepEqual([pyramids.players.length,smouha.players.length],[29,30]);
  assert.equal(pyramids.players.find(p=>p[0]==='mohamed-chibi')[5],'Morocco');
  assert.deepEqual([pyramids.values['nasser-maher'].eur,smouha.values['abdelrahman-amer'].eur,smouha.values['ahmed-abdel-rasoul'].eur],[587000,100000,200000]);
  assert.equal(V.squadReview(state,'Future FC'),null);
});

const japan=require('../data/flashscore-squads/2026-11-25-japan.json');

test('Japan starter batch is reproducible and leaves unchecked clubs and prior careers alone',()=>{
  const previous=catalogueAt(catalogue.parents[japan.edition]);
  const restored=append(japan,previous);
  assert.deepEqual(withoutTM(restored.editions[japan.edition]),withoutTM(catalogue.editions[japan.edition]));
  assert.equal(restored.parents[japan.edition],catalogue.parents[japan.edition]);
  assert.equal(previous.latest,egypt.edition);
  const {countries:[row]}=coverage(japan.edition,'JPN');
  assert.deepEqual([row.reviewed.length,row.blockers.length,row.queue.length],[4,0,16]);
  assert.ok(row.queue.some(c=>c.clubId==='JPN-shonan-bellmare'));
  const W=require('../src/manager-life');
  const profile={name:'Ama Mensah',age:30,gender:'Female',nation:'Japan',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'};
  const old=W.create(profile,'japan-legacy');old.rosterEdition=previous.latest;
  const pinned=W.takeover(old,'Sanfrecce Hiroshima');
  assert.equal(V.squadReview(pinned,'Sanfrecce Hiroshima'),null);
  const starter=W.create(profile,'japan-starter');starter.rosterEdition=japan.edition;
  const fresh=W.takeover(starter,'Sanfrecce Hiroshima');
  assert.equal(fresh.rosterEdition,japan.edition);
  assert.equal(fresh.roster.length,27);
  const haller=W.pool.find(p=>p.club==='Sanfrecce Hiroshima'&&p.name==='Sebastien Haller');
  assert.equal(haller.marketReference.eur,979000);
  assert.equal(haller.marketReference.asOf,null);
  assert.deepEqual(W.pool.find(p=>p.club==='Sanfrecce Hiroshima'&&p.name==='Akito Suzuki').marketReference,{eur:1200000,url:'https://www.transfermarkt.com/akito-suzuki/profil/spieler/914004',asOf:'2026-12-19',checked:'2026-11-25'});
  assert.deepEqual(V.squadReview(fresh,'Pyramids FC'),V.squadReview(pinned,'Pyramids FC'));
  W.activate(pinned);
  assert.ok(!pinned.roster.includes(haller.id));
});

const japanFinal=require('../data/flashscore-squads/2026-11-25-japan-02.json');

test('Japan closeout rebuilds all 16 remaining snapshots without changing the first Japan pin',()=>{
  const previous=catalogueAt(catalogue.parents[japanFinal.edition]);
  assert.equal(previous.latest,japan.edition);
  assert.deepEqual(append(japanFinal,previous),catalogueAt(japanFinal.edition));
  const {countries:[row]}=coverage(japanFinal.edition,'JPN');
  assert.deepEqual([row.reviewed.length,row.blockers.length,row.queue.length,row.publicReferences,row.unquotedReviewedPlayers],[20,0,0,443,176]);
  assert.equal(row.passComplete,true);
  for(const c of ['Shonan Bellmare','Albirex Niigata','Yokohama FC']){
    assert.equal(V.squadReview({rosterEdition:japan.edition},c),null);
    assert.ok(V.squadReview({rosterEdition:japanFinal.edition},c).players.length>=25);
  }
  const fresh={rosterEdition:japanFinal.edition};
  const roster=club=>V.squadReview(fresh,club);
  assert.ok(roster('Gamba Osaka').players.some(p=>p[1]==='Soya Fujiwara'));
  assert.ok(!roster('Albirex Niigata').players.some(p=>p[1]==='Soya Fujiwara'));
  const tokyo=roster('FC Tokyo'),both=tokyo.players.filter(p=>p[1]==='Kento Hashimoto');
  assert.deepEqual(both.map(p=>[p[0],p[3],p[4]]),[
    ['kento-hashimoto-leeszsyr',33,18],['kento-hashimoto-nmq2mcpl',26,42],
  ]);
  assert.equal(tokyo.values[both[0][0]].eur,570000);
  assert.equal(tokyo.values[both[1][0]],undefined);
  assert.equal(tokyo.values['nicolai-vallys'].eur,4000000);
  assert.equal(tokyo.players.find(p=>p[1]==='Nicolai Vallys')[4],null);
  assert.notEqual(roster('Yokohama FC').sources.squad,roster('Yokohama F. Marinos').sources.squad);

  for(const mutate of [
    c=>delete c.playerSources['kento-hashimoto-nmq2mcpl'],
    c=>c.groups.Defenders=c.groups.Defenders.replace('42|26||nmq2McPl','42|26'),
    c=>c.publicValues[1].playerId='kento-hashimoto-nmq2mcpl',
  ]){
    const invalid=structuredClone(japanFinal);
    mutate(invalid.clubs.find(c=>c.clubId==='JPN-fc-tokyo'));
    assert.throws(()=>append(invalid,previous),/invalid\/duplicate|quote must match/);
  }
});


const saudi=require('../data/flashscore-squads/2026-11-25-saudi-arabia.json');

test('Saudi Arabia capture rebuilds the edition, including five Division 1 clubs without changing atlas membership',()=>{
  const previous=catalogueAt(japanFinal.edition);
  assert.deepEqual(append(saudi,previous),catalogueAt(saudi.edition));
  const {countries:[before]}=coverage(previous.latest,'SAU');
  assert.equal(before.queue.length,18);
  const {countries:[after]}=coverage(saudi.edition,'SAU');
  assert.equal(after.passComplete,true);
  assert.deepEqual([after.reviewed.length,after.blockers.length,after.queue.length,after.publicReferences,after.unquotedReviewedPlayers],[18,0,0,301,261]);
  const tierTwo=saudi.clubs.filter(c=>c.reviewSources.some(url=>url.includes('/division-1/')));
  assert.deepEqual(tierTwo.map(c=>c.clubId).sort(),['SAU-al-okhdood','SAU-al-orubah','SAU-al-raed','SAU-al-wehda','SAU-damac']);
  const clubs=catalogue.editions[saudi.edition];
  assert.deepEqual(new Set(Object.values(clubs).map(s=>s.clubId)),new Set(before.queue.map(c=>c.clubId)));
  assert.equal(clubs['Al Hilal'].values['gabriel-martinelli'].eur,44700000);
  assert.equal(clubs['Al Hilal'].values['gabriel-martinelli'].asOf,null);
  for(const player of ['majed-qasheesh','mohammed-maran']){
    assert.equal(clubs['Al Nassr'].players.find(p=>p[0]===player)[4],null);
  }
  assert.equal(clubs['Al Nassr'].players.find(p=>p[0]==='abdulhadi-al-alwan')[3],null);
  assert.ok(!clubs['Al Ahli'].players.some(p=>p[1].startsWith('Faisal Fal')));
});

test('a new Saudi career sees the imported squad while a Japan-era career keeps the baseline',()=>{
  const W=require('../src/manager-life');
  const profile={name:'Ama Mensah',age:30,gender:'Female',nation:'Saudi Arabia',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'};
  const old=W.create(profile,'saudi-legacy');old.rosterEdition=japanFinal.edition;
  const pinned=W.takeover(old,'Al Nassr');
  assert.equal(V.squadReview(pinned,'Al Nassr'),null);
  const next=W.create(profile,'saudi-reviewed');next.rosterEdition=saudi.edition;
  const fresh=W.takeover(next,'Al Nassr');
  assert.equal(fresh.roster.length,32);
  const ronaldo=W.pool.find(p=>p.club==='Al Nassr'&&p.name==='Cristiano Ronaldo');
  assert.equal(ronaldo.marketReference.eur,10100000);
  assert.equal(ronaldo.marketReference.asOf,null);
  assert.ok(fresh.roster.includes(ronaldo.id));
  assert.deepEqual(W.pool.find(p=>p.club==='Al Nassr'&&p.name==='Sadio Mane').marketReference,{eur:5500000,url:'https://www.transfermarkt.com/sadio-mane/profil/spieler/200512',asOf:'2026-12-19',checked:'2026-11-25'});
  assert.equal(new Set(W.pool.filter(p=>p.club==='Al Nassr').map(p=>p.num)).size,32);
  W.activate(pinned);
  assert.equal(pinned.rosterEdition,japanFinal.edition);
  assert.ok(!pinned.roster.includes(ronaldo.id));
});

const england=require('../data/league-squads/2026-11-25-england.json');

test('the official post-window England capture is append-only and closes all atlas slots',()=>{
  const previous=catalogueAt(saudi.edition);
  assert.deepEqual(append(england,previous),catalogueAt(england.edition));
  const {countries:[before]}=coverage(saudi.edition,'ENG');
  const {countries:[after]}=coverage(england.edition,'ENG');
  assert.equal(before.queue.length,20);
  assert.equal(after.passComplete,true);
  assert.deepEqual([after.reviewed.length,after.flashscoreOnly.length,after.blockers.length,after.queue.length,after.publicReferences,after.unquotedReviewedPlayers],[20,0,0,0,518,48]);
  const batch=catalogue.editions[england.edition];
  assert.deepEqual(new Set(Object.values(batch).map(s=>s.clubId)),new Set(before.queue.map(c=>c.clubId)));
  for(const name of ['Coventry City','Hull City','Ipswich Town']) assert.equal(batch[name].sources.squad,england.url);
  const shirt=(club,name)=>batch[club].players.find(row=>row[1]===name)?.[4];
  assert.equal(shirt('Arsenal','Bukayo Saka'),7);
  assert.equal(shirt('Aston Villa','Ollie Watkins'),undefined);
  assert.equal(shirt('Chelsea','Emiliano Martinez'),1);
  assert.equal(shirt('Tottenham Hotspur','Mykhailo Mudryk'),27);
  assert.equal(shirt('Fulham','Bradley Slade'),undefined);
  assert.equal(batch['Manchester City'].published,'2026-09-22');
});

test('league captures reject future dates, conflicting shirts and unsafe source links',()=>{
  const before=catalogueAt(saudi.edition);
  for(const [mutate,message] of [
    [c=>c.published='2026-12-01',/dated, distinct/],
    [c=>c.url='https://www.premierleague.com.example.org/en/news/1234/test',/dated, distinct/],
    [c=>c.clubs[0].groups.Forwards=c.clubs[0].groups.Forwards.replace('Bukayo Saka|7','Bukayo Saka|1'),/duplicated official shirt/],
    [c=>c.clubs[0].positions['bukayo-saka']='GK',/invalid position/],
    [c=>c.clubs[0].publicValues[0].asOf=null,/invalid public value/],
    [c=>c.clubs[0].publicValues[0].asOf='2026-12-01',/invalid public value/],
    [c=>c.clubs[0].publicValues[0].url='https://www.transfermarkt.com.example.org/bukayo-saka/profil/spieler/433177',/invalid public value/],
  ]){
    const bad=structuredClone(england); mutate(bad);
    assert.throws(()=>append(bad,before),message);
  }
});

test('England keeps verified dated quotes distinct from game estimates and preserves career pins',()=>{
  const W=require('../src/manager-life');
  const profile={name:'Ama Mensah',age:30,gender:'Female',nation:'England',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'};
  const pre=W.create(profile,'england-before');pre.rosterEdition=saudi.edition;
  const pinned=W.takeover(pre,'Manchester City');
  const baseline=W.pool.find(p=>p.club==='Manchester City'&&p.name==='Erling Haaland');
  assert.ok(baseline);
  assert.equal(V.squadReview(pinned,'Manchester City'),null);
  const next=W.create(profile,'england-after');next.rosterEdition=england.edition;
  const fresh=W.takeover(next,'Manchester City');
  assert.equal(fresh.roster.length,26);
  const imported=W.pool.find(p=>p.club==='Manchester City'&&p.name==='Erling Haaland');
  assert.deepEqual(imported.marketReference,{eur:220000000,url:'https://www.transfermarkt.com/erling-haaland/profil/spieler/418560/1000/',asOf:'2026-07-22',checked:'2026-11-25'});
  assert.deepEqual(imported.attrs,baseline.attrs);
  assert.deepEqual(W.pool.find(p=>p.club==='Manchester City'&&p.name==='Phil Foden').marketReference,{eur:60000000,url:'https://www.transfermarkt.com/phil-foden/profil/spieler/406635',asOf:'2026-12-19',checked:'2026-11-25'});
  assert.equal(W.pool.find(p=>p.club==='Manchester City'&&p.name==='Rayan Ait-Nouri').pos,'FB');
  W.activate(pinned);
  assert.equal(pinned.rosterEdition,saudi.edition);
  assert.ok(pinned.roster.includes(baseline.id));
  assert.ok(!pinned.roster.includes(imported.id));
});

const spain=require('../data/league-squads/2026-11-25-spain.json');

test('official LaLiga squad pages close all 20 Spain slots without rewriting England',()=>{
  assert.deepEqual(append(spain,catalogueAt(england.edition)),catalogueAt(spain.edition));
  const {countries:[before]}=coverage(england.edition,'ESP');
  const {countries:[after]}=coverage(spain.edition,'ESP');
  const batch=catalogue.editions[spain.edition];
  assert.deepEqual(new Set(Object.values(batch).map(c=>c.clubId)),new Set(before.queue.map(c=>c.clubId)));
  assert.deepEqual([after.reviewed.length,after.blockers.length,after.queue.length,after.publicReferences,after.unquotedReviewedPlayers],[20,0,0,417,226]);
  assert.equal(batch.Getafe.players.find(p=>p[1]==='Dani Carvajal')?.[4],14);
  assert.ok(!batch['Real Madrid'].players.some(p=>p[1]==='Dani Carvajal'));
  assert.equal(batch.Valencia.players.find(p=>p[1]==='Tenes')?.[4],null);
  assert.ok(!Object.hasOwn(batch.Barcelona,'published'));
});

test('LaLiga captures require the official path belonging to each atlas club',()=>{
  const previous=catalogueAt(england.edition);
  for(const [mutate,message] of [
    [c=>c.clubs[0].url=c.clubs[1].url,/expected its official LaLiga squad page/],
    [c=>c.clubs[0].url=c.clubs[0].url.replace('laliga.com','laliga.com.example.org'),/expected its official LaLiga squad page/],
    [c=>c.clubs[0].url+='?season=prior',/expected its official LaLiga squad page/],
    [c=>c.clubs[0].sourceSeason='2025/26',/source season must match/],
    [c=>c.clubs[0].publicValues[0].asOf='2026-12-15',/invalid public value/],
  ]){
    const bad=structuredClone(spain); mutate(bad);
    assert.throws(()=>append(bad,previous),message);
  }
});

test('new Spain careers get sourced squads and public values; older careers keep their roster',()=>{
  const W=require('../src/manager-life');
  const profile={name:'Ama Mensah',age:30,gender:'Female',nation:'Spain',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'};
  const old=W.create(profile,'spain-before'); old.rosterEdition=england.edition;
  const pinned=W.takeover(old,'Barcelona');
  assert.equal(V.squadReview(pinned,'Barcelona'),null);
  const fresh=W.takeover(W.create(profile,'spain-after'),'Barcelona');
  assert.equal(fresh.rosterEdition,V.rosterEdition());
  assert.deepEqual(V.squadReview(fresh,'Barcelona'),catalogue.editions[spain.edition].Barcelona);
  assert.equal(fresh.roster.length,35);
  const player=name=>W.pool.find(p=>p.club==='Barcelona'&&p.name===name);
  const yamal=player('Lamine Yamal');
  assert.equal(yamal.num,10);
  assert.equal(yamal.marketReference.eur,200000000);
  assert.equal(yamal.marketReference.asOf,'2026-06-05');
  assert.deepEqual(player('Joan Garcia').marketReference,{eur:45000000,url:'https://www.transfermarkt.com/joan-garcia/profil/spieler/561613',asOf:'2026-12-19',checked:'2026-11-25'});
  W.activate(pinned);
  assert.ok(!pinned.roster.includes(yamal.id));
  assert.equal(V.squadReview(pinned,'Barcelona'),null);
});

const italy=require('../data/league-squads/2026-11-25-italy.json');

test('the first Italy batch appends six squads and keeps the remaining 14 in the queue',()=>{
  const previous=catalogueAt(spain.edition);
  assert.deepEqual(append(italy,previous),catalogueAt(italy.edition));
  const {countries:[row]}=coverage(italy.edition,'ITA');
  assert.deepEqual([row.reviewed.length,row.flashscoreOnly.length,row.blockers.length,row.queue.length,row.publicReferences,row.unquotedReviewedPlayers],[6,0,0,14,168,18]);
  assert.equal(row.passComplete,false);
  for(const [mutate,message] of [
    [c=>c.clubs[0].url=c.clubs[1].url,/dated match evidence/],
    [c=>c.clubs[0].matchSheet=c.clubs[1].matchSheet,/dated match evidence/],
    [c=>c.clubs[0].matchDate='2026-12-01',/dated match evidence/],
    [c=>c.clubs[0].publicValues[0].asOf=null,/invalid public value/],
  ]){
    const bad=structuredClone(italy); mutate(bad);
    assert.throws(()=>append(bad,previous),message);
  }
});

test('new Como careers use the opening Italy edition and old careers keep their roster pin',()=>{
  const W=require('../src/manager-life');
  const profile={name:'Ama Mensah',age:30,gender:'Female',nation:'Italy',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'};
  const old=W.create(profile,'italy-before');old.rosterEdition=spain.edition;
  const pinned=W.takeover(old,'Como');
  assert.equal(V.squadReview(pinned,'Como'),null);
  const career=W.create(profile,'italy-after');career.rosterEdition=italy.edition;
  const fresh=W.takeover(career,'Como');
  const player=name=>W.pool.find(p=>p.club==='Como'&&p.name===name);
  assert.equal(fresh.roster.length,32);
  assert.equal(V.squadReview(fresh,'Como').matchDate,'2026-11-21');
  const paz=player('Nico Paz');
  assert.equal(paz.num,10);
  assert.equal(paz.marketReference.eur,80000000);
  assert.equal(paz.marketReference.asOf,'2026-05-29');
  assert.deepEqual(player('Jean Butez').marketReference,{eur:8000000,url:'https://www.transfermarkt.com/jean-butez/profil/spieler/290537',asOf:'2026-12-19',checked:'2026-11-25'});
  W.activate(pinned);
  assert.ok(!pinned.roster.includes(paz.id));
});

const italySecond=require('../data/league-squads/2026-11-25-italy-02.json');

test('the second Italy batch is reproducible and closes eight more slots without replacing earlier squads',()=>{
  const previous=catalogueAt(italy.edition);
  const next=append(italySecond,previous);
  assert.deepEqual(next,catalogueAt(italySecond.edition));
  const {countries:[row]}=coverage(italySecond.edition,'ITA');
  assert.deepEqual([row.reviewed.length,row.flashscoreOnly.length,row.blockers.length,row.publicReferences,row.unquotedReviewedPlayers],[14,0,0,364,84]);
  assert.deepEqual(row.queue.map(c=>c.clubId),['ITA-fiorentina','ITA-udinese','ITA-roma','ITA-bologna','ITA-monza','ITA-parma']);
  const batch=next.editions[italySecond.edition];
  assert.equal(batch.Lazio.sources.matchSheet,batch.Lecce.sources.matchSheet);
  assert.equal(batch.Lecce.matchDate,'2026-11-21');
  assert.equal(batch.Frosinone.players.find(p=>p[1]==='Romano Schmid')[4],10);
  assert.ok(!batch.Frosinone.players.some(p=>p[1]==='Francesco Gelli'));
  assert.equal(batch.Juventus.players.find(p=>p[1]==='Stefano Mangiapoco')[4],null);
});

test('a fresh Milan career uses the second Italy batch and a prior pin stays on its original squad',()=>{
  const W=require('../src/manager-life');
  const profile={name:'Ama Mensah',age:30,gender:'Female',nation:'Italy',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'};
  const previous=W.create(profile,'milan-before');previous.rosterEdition=italy.edition;
  const pinned=W.takeover(previous,'Milan');
  const original=[...pinned.roster];
  assert.equal(V.squadReview(pinned,'Milan'),null);
  const fresh=W.takeover(W.create(profile,'milan-after'),'Milan');
  assert.deepEqual(V.squadReview(fresh,'Milan'),catalogue.editions[italySecond.edition].Milan);
  const player=name=>W.pool.find(p=>p.club==='Milan'&&p.name===name);
  assert.equal(fresh.roster.length,35);
  assert.equal(player('Goncalo Ramos').marketReference.eur,50000000);
  assert.equal(player('Goncalo Ramos').marketReference.asOf,'2026-07-22');
  assert.deepEqual(player('Mario Gila').marketReference,{eur:30000000,url:'https://www.transfermarkt.com/mario-gila/profil/spieler/618341',asOf:'2026-12-19',checked:'2026-11-25'});
  assert.notEqual(player('Alphadjo Cisse').id,player('El Hadji Malick Cisse').id);
  W.activate(pinned);
  assert.deepEqual(pinned.roster,original);
  assert.equal(pinned.rosterEdition,italy.edition);
});

const italyFinal=require('../data/league-squads/2026-11-25-italy-03.json');

test('the closing Italy batch fills exactly the six outstanding atlas slots',()=>{
  const previous=catalogueAt(italySecond.edition);
  const next=append(italyFinal,previous);
  assert.deepEqual(next,catalogueAt(italyFinal.edition));
  const {countries:[before]}=coverage(italySecond.edition,'ITA');
  const {countries:[after]}=coverage(italyFinal.edition,'ITA');
  const batch=next.editions[italyFinal.edition];
  assert.deepEqual(new Set(Object.values(batch).map(c=>c.clubId)),new Set(before.queue.map(c=>c.clubId)));
  assert.deepEqual([after.reviewed.length,after.blockers.length,after.queue.length,after.publicReferences,after.unquotedReviewedPlayers],[20,0,0,516,101]);
  assert.equal(after.passComplete,true);
  assert.equal(batch.Fiorentina.matchDate,'2026-11-23');
  assert.equal(batch.Fiorentina.sources.matchSheet,batch.Monza.sources.matchSheet);
  assert.equal(batch.Roma.players.find(p=>p[1]==='Devis Vasquez')[4],32);
  assert.equal(batch.Roma.players.find(p=>p[1]==='Antonio Arena')[4],null);
  assert.equal(batch.Parma.players.find(p=>p[1]==='Ousmane Diallo')[4],7);
  assert.ok(!batch.Parma.players.some(p=>p[1]==='Djibril Diallo'));
});

test('fresh Roma careers get the sourced Malen quote without disturbing the earlier roster pin',()=>{
  const W=require('../src/manager-life');
  const profile={name:'Ama Mensah',age:30,gender:'Female',nation:'Italy',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'};
  const old=W.create(profile,'rome-before');old.rosterEdition=italySecond.edition;
  const pinned=W.takeover(old,'Roma');
  assert.equal(V.squadReview(pinned,'Roma'),null);
  const fresh=W.takeover(W.create(profile,'rome-after'),'Roma');
  assert.deepEqual(V.squadReview(fresh,'Roma'),catalogue.editions[italyFinal.edition].Roma);
  assert.equal(fresh.roster.length,28);
  const player=name=>W.pool.find(p=>p.club==='Roma'&&p.name===name);
  assert.equal(player('Donyell Malen').marketReference.eur,55000000);
  assert.equal(player('Donyell Malen').marketReference.asOf,'2026-09-22');
  assert.deepEqual(player('Rodrigo Mora').marketReference,{eur:38000000,url:'https://www.transfermarkt.com/rodrigo-mora/profil/spieler/957653',asOf:'2026-12-19',checked:'2026-11-25'});
  W.activate(pinned);
  assert.equal(pinned.rosterEdition,italySecond.edition);
  assert.equal(V.squadReview(pinned,'Roma'),null);
});

const germany=require('../data/league-squads/2026-11-25-germany-01.json');

test('official Bundesliga listings and dated match reports append four German squads',()=>{
  const previous=catalogueAt(italyFinal.edition);
  const next=append(germany,previous);
  assert.deepEqual(next,catalogueAt(germany.edition));
  const {countries:[row]}=coverage(germany.edition,'GER');
  assert.deepEqual([row.reviewed.length,row.flashscoreOnly.length,row.blockers.length,row.queue.length,row.publicReferences,row.unquotedReviewedPlayers],[4,0,0,14,116,14]);
  const batch=next.editions[germany.edition];
  assert.equal(batch['VfB Stuttgart'].sources.matchSheet,batch['Schalke 04'].sources.matchSheet);
  assert.equal(batch.Paderborn.matchDate,'2026-11-21');
  assert.ok(!Object.hasOwn(batch.Paderborn,'published'));
  const paderborn=batch.Paderborn.players;
  assert.deepEqual(paderborn.find(p=>p[1]==='Santiago Castañeda').slice(2,6),['DM',22,5,'United States']);
  for(const [mutate,message] of [
    [c=>c.clubs[0].url=c.clubs[1].url,/expected its Bundesliga squad/],
    [c=>c.clubs[0].matchSheet=c.clubs[3].matchSheet,/dated match evidence/],
    [c=>c.clubs[0].matchDate='2026-11-26',/dated match evidence/],
    [c=>c.clubs[0].sourceSeason='2025/26',/source season must match/],
    [c=>c.clubs[0].publicValues[0].asOf='2026-12-10',/invalid public value/],
  ]){
    const bad=structuredClone(germany); mutate(bad);
    assert.throws(()=>append(bad,previous),message);
  }
});

test('Schalke loads its sourced first team and older careers retain their roster',()=>{
  const W=require('../src/manager-life');
  const profile={name:'Ama Mensah',age:30,gender:'Female',nation:'Germany',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'};
  const prior=W.create(profile,'schalke-before');prior.rosterEdition=italyFinal.edition;
  const pinned=W.takeover(prior,'Schalke 04');
  const original=[...pinned.roster];
  assert.equal(V.squadReview(pinned,'Schalke 04'),null);
  const fresh=W.takeover(W.create(profile,'schalke-after'),'Schalke 04');
  assert.deepEqual(V.squadReview(fresh,'Schalke 04'),catalogue.editions[germany.edition]['Schalke 04']);
  assert.equal(fresh.roster.length,34);
  const player=name=>W.pool.find(p=>p.club==='Schalke 04'&&p.name===name);
  assert.deepEqual(player('Edin Džeko').marketReference,{eur:1000000,url:'https://www.transfermarkt.com/edin-dzeko/profil/spieler/28396',asOf:'2026-06-01',checked:'2026-11-25'});
  assert.deepEqual(player('Loris Karius').marketReference,{eur:1200000,url:'https://www.transfermarkt.com/loris-karius/profil/spieler/85864',asOf:'2026-12-19',checked:'2026-11-25'});
  W.activate(pinned);
  assert.equal(pinned.rosterEdition,italyFinal.edition);
  assert.deepEqual(pinned.roster,original);
});

const germanySecond=require('../data/league-squads/2026-12-17-germany-02.json');

test('Bundesliga batch two appends six squads with separate check, match and valuation dates',()=>{
  const prior=catalogueAt(germany.edition), next=append(germanySecond,prior);
  assert.deepEqual(next,catalogueAt(germanySecond.edition));
  const {summary}=coverage(germanySecond.edition,'GER');
  assert.deepEqual([summary.reviewed,summary.documentedBlockers,summary.pendingPass,summary.publicReferences,summary.unquotedReviewedPlayers],[10,0,8,277,37]);
  const batch=next.editions[germanySecond.edition];
  const bayern=batch['Bayern Munich'];
  assert.deepEqual([bayern.checked,bayern.matchDate,bayern.values['michael-olise'].asOf],['2026-12-17','2026-11-20','2026-12-10']);
  assert.equal(bayern.sources.matchSheet,batch['FC Köln'].sources.matchSheet);
  assert.deepEqual(batch['Eintracht Frankfurt'].players.find(p=>p[0]==='otavio').slice(2,6),['DC',21,5,'Brazil']);
  const bad=structuredClone(germanySecond);
  bad.loanMoves[0].toClubId='GER-bayern-munich';
  assert.throws(()=>append(bad,prior),/Unsupported loan evidence/);
  bad.baselineMove.fromId='m1:GER-sc-freiburg:2';
  bad.loanMoves=structuredClone(germanySecond.loanMoves);
  assert.throws(()=>append(bad,prior),/Unsupported baseline move evidence/);
  bad.baselineMove=structuredClone(germanySecond.baselineMove);
  bad.clubs.find(c=>c.clubId==='GER-fc-kln').groups.Forwards=bad.clubs.find(c=>c.clubId==='GER-fc-kln').groups.Forwards.replace(/\nMikey Moore[^\n]*/, '');
  delete bad.clubs.find(c=>c.clubId==='GER-fc-kln').positions['mikey-moore'];
  assert.throws(()=>append(bad,prior),/Loan evidence must match both squad rows/);
});

test('Mikey Moore plays only for the loan club in new careers and remains pinned in older ones',()=>{
  const W=require('../src/manager-life');
  const profile={name:'Ama Mensah',age:30,gender:'Female',nation:'England',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'};
  const old=W.create(profile,'spurs-before-germany');old.rosterEdition=germany.edition;
  const pinned=W.takeover(old,'Tottenham Hotspur');
  const id='m1:ENG-tottenham-hotspur:verified:mikey-moore';
  assert.ok(pinned.roster.includes(id));
  const fresh=W.takeover(W.create(profile,'koeln-after-germany'),'FC Köln');
  assert.equal(fresh.roster.length,33);
  assert.deepEqual(W.pool.filter(p=>p.name==='Mikey Moore').map(p=>p.club),['FC Köln']);
  assert.deepEqual(W.pool.filter(p=>p.name==='Noah Atubolu').map(p=>p.club),['Eintracht Frankfurt']);
  const koeln=V.squadReview(fresh,'FC Köln');
  assert.equal(koeln.sources['loan:mikey-moore'],germanySecond.loanMoves[0].url);
  assert.ok(!V.squadReview(fresh,'Tottenham Hotspur').players.some(p=>p[0]==='mikey-moore'));
  W.activate(JSON.parse(JSON.stringify(pinned)));
  assert.deepEqual(W.pool.filter(p=>p.name==='Mikey Moore').map(p=>p.club),['Tottenham Hotspur']);
  assert.ok(W.pool.some(p=>p.id===id));
  assert.ok(W.pool.some(p=>p.name==='Noah Atubolu'&&p.club==='SC Freiburg'));
});

const germanyThird=require('../data/league-squads/2026-12-17-germany-03.json');

test('Bundesliga batch three appends four sourced squads and rejects unverified row exclusions',()=>{
  const prior=catalogueAt(germanySecond.edition), next=append(germanyThird,prior);
  assert.deepEqual(next,catalogueAt(germanyThird.edition));
  const {summary,countries:[germanyRow]}=coverage(germanyThird.edition,'GER');
  assert.deepEqual([summary.reviewed,summary.documentedBlockers,summary.pendingPass,summary.publicReferences,summary.unquotedReviewedPlayers],[14,0,4,392,51]);
  assert.deepEqual(germanyRow.queue.map(c=>c.club).sort(),['Elversberg','Hamburger SV','SC Freiburg','Werder Bremen']);
  const batch=next.editions[germanyThird.edition];
  assert.equal(batch['Borussia Dortmund'].sources.matchSheet,batch['Borussia Mönchengladbach'].sources.matchSheet);
  assert.deepEqual(batch['Bayer Leverkusen'].players.find(p=>p[0]==='guela-doue').slice(2,6),['WB',24,20,'Ivory Coast']);
  assert.equal(batch['Borussia Dortmund'].values['nico-schlotterbeck'].eur,55_000_000);
  const bad=structuredClone(germanyThird);
  bad.baselineMoves[0].fromId='m1:TUR-be-ikta:6';
  assert.throws(()=>append(bad,prior),/Unsupported baseline move evidence/);
});

test('Dortmund inherits Nwaneri on loan, preserving the Arsenal pin and excluding only exact baseline copies',()=>{
  const W=require('../src/manager-life');
  const profile={name:'Ama Mensah',age:30,gender:'Female',nation:'England',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'};
  const old=W.create(profile,'arsenal-before-germany');old.rosterEdition=germanySecond.edition;
  const pinned=W.takeover(old,'Arsenal');
  const id='m1:ENG-arsenal:verified:ethan-nwaneri';
  assert.ok(pinned.roster.includes(id));
  const fresh=W.takeover(W.create(profile,'dortmund-after-germany'),'Borussia Dortmund');
  assert.equal(fresh.roster.length,33);
  const assigned=name=>W.pool.filter(p=>p.name===name).map(p=>p.club);
  for(const [name,club] of [['Ethan Nwaneri','Borussia Dortmund'],['Mikey Moore','FC Köln'],['Guéla Doué','Bayer Leverkusen'],['Felix Uduokhai','Union Berlin'],['Joe Scally','Borussia Mönchengladbach'],['Facundo Medina','Bayer Leverkusen'],['Victor Boniface','Bayer Leverkusen']])assert.deepEqual(assigned(name),[club]);
  W.activate(JSON.parse(JSON.stringify(pinned)));
  assert.deepEqual(assigned('Ethan Nwaneri'),['Arsenal']);
  assert.ok(assigned('Guéla Doué').includes('Strasbourg'));
});

const germanyFinal=require('../data/league-squads/2026-12-17-germany-04.json');

test('the final Bundesliga batch closes every German atlas slot',()=>{
  const prior=catalogueAt(germanyThird.edition), next=append(germanyFinal,prior);
  assert.deepEqual(next,catalogueAt(germanyFinal.edition));
  const {summary,countries:[germanyRow]}=coverage(germanyFinal.edition,'GER');
  assert.deepEqual([summary.reviewed,summary.documentedBlockers,summary.pendingPass,summary.publicReferences,summary.unquotedReviewedPlayers],[18,0,0,503,63]);
  assert.ok(germanyRow.passComplete);
  const batch=next.editions[germanyFinal.edition];
  assert.equal(batch['Werder Bremen'].sources.matchSheet,batch['Hamburger SV'].sources.matchSheet);
  assert.equal(batch.Elversberg.sources.matchSheet,batch['SC Freiburg'].sources.matchSheet);
  assert.deepEqual(batch['Hamburger SV'].players.find(p=>p[0]==='mario-vuskovic').slice(2,6),['DC',25,44,'Croatia']);
  assert.deepEqual(batch['SC Freiburg'].values['igor-matanovic'],{eur:40_000_000,url:'https://www.transfermarkt.com/igor-matanovic/profil/spieler/605268/sort/matches',asOf:'2026-12-10',checked:'2026-12-17'});
});

test('new Bremen careers get Regeer on loan while older careers keep the Ajax baseline',()=>{
  const W=require('../src/manager-life');
  const profile={name:'Ama Mensah',age:30,gender:'Female',nation:'Netherlands',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'};
  const old=W.create(profile,'ajax-before-germany-closeout');old.rosterEdition=germanyThird.edition;
  const pinned=W.takeover(old,'Ajax');
  const oldId='m1:NED-ajax:10';
  assert.ok(pinned.roster.includes(oldId));
  const fresh=W.takeover(W.create(profile,'bremen-after-germany-closeout'),'Werder Bremen');
  assert.equal(fresh.roster.length,36);
  const assigned=name=>W.pool.filter(p=>p.name===name).map(p=>p.club);
  assert.deepEqual(assigned('Youri Regeer'),['Werder Bremen']);
  assert.deepEqual(assigned('Maximilian Rohr'),['Elversberg']);
  assert.deepEqual(assigned('Noah Atubolu'),['Eintracht Frankfurt']);
  W.activate(JSON.parse(JSON.stringify(pinned)));
  assert.deepEqual(assigned('Youri Regeer'),['Ajax']);
  assert.ok(W.pool.some(p=>p.id===oldId));
});

const franceFirst=require('../data/league-squads/2026-11-25-france-01.json');

test('Ligue 1 batches replay with pinned squad sources, official match checks and dated market references',()=>{
  const prior=catalogueAt(germanyFinal.edition);
  const next=append(franceFirst,prior);
  assert.deepEqual(next,catalogueAt(franceFirst.edition));
  const {summary,countries:[france]}=coverage(franceFirst.edition,'FRA');
  assert.deepEqual([summary.reviewed,summary.documentedBlockers,summary.pendingPass,summary.publicReferences,summary.unquotedReviewedPlayers],[4,0,14,98,7]);
  assert.ok(france.queue.some(c=>c.club==='Rennes'));
  const batch=next.editions[franceFirst.edition];
  assert.deepEqual(Object.values(batch).map(c=>c.players.length),[26,29,25,25]);
  assert.equal(batch.Nice.sources.leagueMatch,batch['Paris Saint-Germain'].sources.leagueMatch);
  assert.deepEqual(batch.Nice.players.find(p=>p[0]==='junior-mandza').slice(2,6),['CM',17,35,'France']);
  assert.equal(batch.Lille.sources['player:maxima-goffi'],'https://www.losc.fr/joueurs/maxima-goffi');
  assert.equal(batch.Lille.values['ayase-ueda'].eur,20_000_000);
  for(const [mutate,error] of [
    [c=>{c.clubs[0].leagueMatch=c.clubs[2].leagueMatch;},/expected its Ligue 1 squad/],
    [c=>{c.clubs[0].supplements['David Boly']=c.clubs[1].url;},/invalid supplementary evidence/],
    [c=>{c.clubs[0].publicValues[0].asOf='2026-12-08';},/invalid public value/],
    [c=>{c.baselineMoves[0].fromId='m1:FRA-rennes:6';},/Unsupported baseline move evidence/],
    [c=>{c.baselineMoves.push(c.baselineMoves[0]);},/Duplicate baseline move evidence/],
  ]){
    const bad=structuredClone(franceFirst);mutate(bad);
    assert.throws(()=>append(bad,prior),error);
  }
});

test('new Ligue 1 careers include sourced values and remove only the pinned legacy rows',()=>{
  const W=require('../src/manager-life');
  const profile={name:'Ama Mensah',age:30,gender:'Female',nation:'France',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'};
  const old=W.create(profile,'rennes-before-france');old.rosterEdition=germanyFinal.edition;
  const pinned=W.takeover(old,'Rennes');
  assert.ok(pinned.roster.includes('m1:FRA-rennes:5'));
  const fresh=W.takeover(W.create(profile,'nice-after-france'),'Nice');
  assert.equal(fresh.roster.length,29);
  const named=name=>W.pool.filter(p=>p.name===name);
  for(const [name,club] of [['Alidu Seidu','Nice'],['Yéhvann Diouf','Nice'],['Ayase Ueda','Lille'],['Orlando Gill','Lille'],['Elye Wahi','Nice']])assert.deepEqual(named(name).map(p=>p.club),[club]);
  assert.deepEqual(named('Vitinha').map(p=>p.club).sort(),['Genoa','Paris Saint-Germain']);
  assert.equal(named('Elye Wahi')[0].marketReference.eur,18_000_000);
  assert.equal(named('Junior Mandza')[0].marketReference,null);
  W.activate(JSON.parse(JSON.stringify(pinned)));
  assert.ok(named('Alidu Seidu').some(p=>p.club==='Rennes'));
  assert.ok(named('Ayase Ueda').some(p=>p.club==='Feyenoord'));
});

const franceFinal=require('../data/league-squads/2026-11-25-france-02.json');

test('Ligue 1 closeout replays all 14 remaining squads with no open French slots',()=>{
  const prior=catalogueAt(franceFirst.edition),next=append(franceFinal,prior);
  assert.deepEqual(next,catalogueAt(franceFinal.edition));
  assert.deepEqual(next.editions[franceFirst.edition],prior.editions[franceFirst.edition]);
  const {summary,countries:[france]}=coverage(franceFinal.edition,'FRA');
  assert.deepEqual([summary.total,summary.reviewed,summary.documentedBlockers,summary.pendingPass,summary.publicReferences,summary.unquotedReviewedPlayers],[18,18,0,0,390,92]);
  assert.ok(france.passComplete);
  assert.deepEqual(france.queue,[]);
  const batch=next.editions[franceFinal.edition];
  assert.deepEqual(Object.values(batch).map(c=>c.players.length),[30,25,27,24,32,29,23,32,26,25,25,26,26,27]);
  assert.equal(batch['Le Havre'].matchDate,'2026-11-20');
  assert.equal(batch.Monaco.matchDate,'2026-11-21');
  assert.equal(batch['Paris FC'].matchDate,'2026-11-22');
  assert.equal(batch.Angers.sources.leagueMatch,batch['Paris FC'].sources.leagueMatch);
  assert.equal(batch.Strasbourg.players.find(p=>p[0]==='dario-essugo')[4],14);
  assert.equal(batch.Strasbourg.players.find(p=>p[0]==='sekou-mara')[4],null);
  assert.equal(batch['Le Havre'].players.find(p=>p[0]==='louis-moussier')[4],null);
  assert.equal(batch['Le Havre'].players.find(p=>p[0]==='hakim-dongopandji')[4],33);
  assert.equal(batch.Marseille.players.filter(p=>p[2]==='GK').length,4);
  assert.equal(batch.Marseille.values['igor-paixao'].asOf,'2026-06-01');
  assert.notEqual(batch.Marseille.values['igor-paixao'].asOf,batch.Marseille.matchDate);
  const bad=structuredClone(franceFinal);
  bad.clubs.find(c=>c.clubId==='FRA-angers').matchDate='2026-11-21';
  assert.throws(()=>append(bad,prior),/expected its Ligue 1 squad and dated match evidence/);
});

test('France closeout preserves career pins and distinguishes sourced values and namesakes',()=>{
  const W=require('../src/manager-life');
  const profile={name:'Ama Mensah',age:30,gender:'Female',nation:'France',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'};
  const old=W.create(profile,'before-france-closeout');old.rosterEdition=franceFirst.edition;
  const pinned=W.takeover(old,'Feyenoord');
  const oldId='m1:NED-feyenoord:18';
  assert.ok(pinned.roster.includes(oldId));
  const fresh=W.takeover(W.create(profile,'after-france-closeout'),'Toulouse');
  assert.equal(fresh.rosterEdition,V.rosterEdition());
  assert.equal(fresh.roster.length,32);
  const named=name=>W.pool.filter(p=>p.name===name);
  for(const move of franceFinal.baselineMoves){
    const dest=franceFinal.clubs.find(c=>c.clubId===move.toClubId);
    assert.ok(named(move.player).some(p=>p.id.startsWith(`m1:${dest.clubId}:verified:`)));
    assert.ok(!W.pool.some(p=>p.id===move.fromId));
  }
  assert.deepEqual(named('Casper Tengstedt').map(p=>p.club),['Toulouse']);
  assert.equal(named('Guillaume Restes')[0].marketReference.eur,18_000_000);
  assert.deepEqual(named('Casper Tengstedt')[0].marketReference,{eur:8000000,url:'https://www.transfermarkt.com/casper-tengstedt/profil/spieler/464598',asOf:'2026-12-19',checked:'2026-11-25'});
  assert.ok(named('Otávio').some(p=>p.club==='Eintracht Frankfurt'));
  assert.ok(named('Otávio Ataíde').some(p=>p.club==='Paris FC'));
  assert.deepEqual(named('Alex Teixeira').map(p=>p.club).sort(),['Le Havre']);
  W.activate(JSON.parse(JSON.stringify(pinned)));
  assert.ok(named('Casper Tengstedt').some(p=>p.id===oldId&&p.club==='Feyenoord'));
  assert.equal(V.squadReview(pinned,'Toulouse'),null);
});

const netherlands=require('../data/league-squads/2026-11-25-netherlands-01.json');

test('Dutch review replays all 18 atlas slots with pinned evidence for both competitions',()=>{
  const prior=catalogueAt(franceFinal.edition),next=append(netherlands,prior);
  assert.deepEqual(next,catalogueAt(netherlands.edition));
  const {summary,countries:[dutch]}=coverage(netherlands.edition,'NED');
  assert.deepEqual([summary.total,summary.reviewed,summary.documentedBlockers,summary.pendingPass,summary.publicReferences,summary.unquotedReviewedPlayers],[18,18,0,0,391,97]);
  assert.ok(dutch.passComplete);
  assert.equal(coverage(prior.latest,'NED').summary.pendingPass,18);
  const batch=next.editions[netherlands.edition];
  assert.deepEqual(Object.keys(batch).filter(name=>batch[name].competition==='Eerste Divisie'),['Heracles Almelo','NAC Breda','Volendam']);
  assert.equal(Object.values(batch).filter(c=>c.competition==='Eredivisie').length,15);
  assert.equal(batch['PSV Eindhoven'].values['ricardo-pepi'].eur,30_000_000);
  assert.equal(batch['PSV Eindhoven'].values['ricardo-pepi'].asOf,'2026-09-25');
  assert.equal(batch['Sparta Rotterdam'].players.find(p=>p[1]==='Filip Bednarek')[4],null);
  for(const change of [
    c=>{c.clubs[0].url=c.clubs[1].url;},
    c=>{c.clubs[0].season=c.clubs[0].sourceSeason='2025/26';},
    c=>{c.clubs[0].matchDate='2026-11-21';},
    c=>{c.clubs[9].leagueMatch=c.clubs[0].leagueMatch;},
    c=>{c.clubs[14].competition='Eredivisie';},
    c=>{c.clubs[14].details=c.clubs[9].details;},
  ]){
    const bad=structuredClone(netherlands);change(bad);
    assert.throws(()=>append(bad,prior),/expected its Dutch squad and dated match evidence/);
  }
  const badQuote=structuredClone(netherlands);badQuote.clubs[1].publicValues[0].asOf='2026-12-04';
  assert.throws(()=>append(badQuote,prior),/invalid public value/);
  const badMove=structuredClone(netherlands);badMove.baselineMoves[0].fromId=badMove.baselineMoves[1].fromId;
  assert.throws(()=>append(badMove,prior),/Unsupported baseline move evidence/);
});

test('Dutch careers keep earlier roster pins and apply only reviewed identity and value changes',()=>{
  const W=require('../src/manager-life');
  const profile={name:'Ama Mensah',age:30,gender:'Female',nation:'Netherlands',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'};
  const prior=W.create(profile,'before-dutch-review');prior.rosterEdition=franceFinal.edition;
  const older=W.takeover(prior,'PSV Eindhoven');
  assert.equal(V.squadReview(older,'PSV Eindhoven'),null);
  const fresh=W.create(profile,'after-dutch-review');fresh.rosterEdition=netherlands.edition;
  const active=W.takeover(fresh,'PSV Eindhoven');
  assert.equal(active.roster.length,30);
  const named=name=>W.pool.filter(p=>p.name===name);
  for(const move of netherlands.baselineMoves){
    assert.ok(named(move.player).some(p=>p.id.startsWith(`m1:${move.toClubId}:verified:`)));
    assert.ok(!W.pool.some(p=>p.id===move.fromId));
  }
  for(const [n,club] of [['Casper Tengstedt','Toulouse'],['Søren Tengstedt','Go Ahead Eagles'],['Neville Ogidi Nwankwo','Utrecht'],['Nigel Ogidi Nwankwo','Telstar'],['Aymen Sliti','Excelsior'],['Youri Regeer','Werder Bremen']]){
    assert.deepEqual(named(n).map(p=>p.club),[club]);
  }
  assert.equal(named('Ricardo Pepi')[0].marketReference.eur,30_000_000);
  assert.equal(named('Charles-Andreas Brym')[0].marketReference.asOf,'2026-05-28');
  assert.equal(named('Givairo Read')[0].marketReference.eur,30_000_000);
  assert.deepEqual(named('Ryan Flamingo')[0].marketReference,{eur:10000000,url:'https://www.transfermarkt.com/ryan-flamingo/profil/spieler/586429',asOf:'2026-12-19',checked:'2026-11-25'});
  W.activate(JSON.parse(JSON.stringify(older)));
  assert.ok(W.pool.some(p=>p.id==='m1:POR-estrela-amadora:17'));
  assert.ok(!W.pool.some(p=>p.id.startsWith('m1:NED-psv-eindhoven:verified:')));
});

const portugal=require('../data/league-squads/2026-11-25-portugal-01.json');

test('Portugal opening batch replays with dated evidence and leaves the other atlas slots queued',()=>{
  const prior=catalogueAt(netherlands.edition), next=append(portugal,prior);
  assert.deepEqual(next,catalogueAt(portugal.edition));
  const {summary}=coverage(portugal.edition,'POR');
  assert.deepEqual([summary.total,summary.reviewed,summary.pendingPass,summary.publicReferences,summary.unquotedReviewedPlayers],[18,4,14,103,13]);
  const batch=next.editions[portugal.edition];
  assert.deepEqual(Object.values(batch).map(c=>c.players.length),[27,30,31,28]);
  assert.ok(Object.values(batch).every(c=>c.competition==='Liga Portugal Betclic'));
  for (const change of [
    c=>{c.clubs[0].url=c.clubs[1].url;},
    c=>{c.clubs[1].matchDate='2026-12-05';},
    c=>{c.clubs[2].competition='Liga Portugal 2 Meu Super';},
    c=>{c.clubs[0].officialSquad=c.clubs[2].officialSquad;},
  ]){
    const bad=structuredClone(portugal);change(bad);
    assert.throws(()=>append(bad,prior),/expected its Liga Portugal squad and dated match evidence/);
  }
  const bad=structuredClone(portugal);
  bad.clubs[0].publicValues[1].asOf='2026-12-14';
  assert.throws(()=>append(bad,prior),/invalid public value/);
  const badLoan=structuredClone(portugal);
  badLoan.loanMoves[0].fromClubId='ENG-chelsea';
  assert.throws(()=>append(badLoan,prior),/Unsupported loan/);
});

test('Portugal edition moves Echeverri for new careers only and separates the two Luis Suárez identities',()=>{
  const W=require('../src/manager-life');
  const profile={name:'Ama Mensah',age:30,gender:'Female',nation:'Portugal',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'};
  const old=W.create(profile,'before-portugal-review');old.rosterEdition=netherlands.edition;
  const saved=W.takeover(old,'Manchester City');
  assert.ok(saved.roster.includes('m1:ENG-manchester-city:verified:claudio-echeverri'));
  const fresh=W.create(profile,'after-portugal-review');fresh.rosterEdition=portugal.edition;
  W.takeover(fresh,'Benfica');
  const named=n=>W.pool.filter(p=>p.name===n);
  assert.deepEqual(named('Claudio Echeverri').map(p=>p.club),['Benfica']);
  assert.deepEqual(named('Luis Suárez').map(p=>p.club).sort(),['Inter Miami','Sporting CP']);
  assert.equal(named('Gianluca Prestianni')[0].marketReference.eur,40_000_000);
  assert.equal(named('Gianluca Prestianni')[0].marketReference.asOf,'2026-09-29');
  assert.deepEqual(named('Claudio Echeverri')[0].marketReference,{eur:18000000,url:'https://www.transfermarkt.com/claudio-echeverri/profil/spieler/994536',asOf:'2026-12-19',checked:'2026-11-25'});
  W.activate(JSON.parse(JSON.stringify(saved)));
  assert.deepEqual(named('Claudio Echeverri').map(p=>p.club),['Manchester City']);
});

const portugalCloseout=require('../data/league-squads/2026-11-25-portugal-02.json');

test('Portugal closeout replays all remaining atlas slots with correct divisions and cutoff',()=>{
  const prior=catalogueAt(portugal.edition), next=append(portugalCloseout,prior);
  assert.deepEqual(next,catalogueAt(portugalCloseout.edition));
  assert.equal(next.parents[portugalCloseout.edition],portugal.edition);
  const {summary,countries:[country]}=coverage(portugalCloseout.edition,'POR');
  assert.deepEqual([summary.total,summary.reviewed,summary.documentedBlockers,summary.pendingPass,summary.publicReferences,summary.unquotedReviewedPlayers],[18,18,0,0,400,151]);
  const clubs=V.editionClubs(portugalCloseout.edition);
  const squads=country.reviewed.map(name=>clubs[name]);
  assert.deepEqual(squads.filter(r=>r.competition==='Liga Portugal 2 Meu Super').map(r=>r.clubId).sort(),['POR-avs','POR-tondela']);
  assert.equal(squads.filter(r=>r.competition==='Liga Portugal Betclic').length,16);
  assert.equal(clubs.AVS.sources.matchSheet,clubs.Tondela.sources.matchSheet);
  assert.notEqual(clubs.AVS.sources.leagueMatch,clubs.Tondela.sources.leagueMatch);
  assert.equal(clubs.Estoril.matchDate,'2026-11-21');
  assert.equal(clubs.Tondela.players.find(r=>r[0]==='lucas-canizares')[4],1);
  assert.equal(clubs.AVS.players.find(r=>r[0]==='carlos-ponck')[4],6);
  assert.equal(clubs.AVS.players.filter(r=>r[0].includes('ponck')).length,1);
  assert.equal(clubs.Alverca.players.find(r=>r[0]==='noah-raveyre')[4],null);
  for(const change of [
    c=>{c.clubs.find(r=>r.clubId==='POR-avs').competition='Liga Portugal Betclic';},
    c=>{c.clubs.find(r=>r.clubId==='POR-tondela').leagueMatch=c.clubs.find(r=>r.clubId==='POR-avs').leagueMatch;},
    c=>{c.clubs.find(r=>r.clubId==='POR-estoril').matchDate='2027-01-04';},
    c=>{c.clubs[0].url=c.clubs[0].url.replace('vs2026-2027','vs2025-2026');},
  ]){
    const bad=structuredClone(portugalCloseout);change(bad);
    assert.throws(()=>append(bad,prior),/expected its Liga Portugal squad and dated match evidence/);
  }
  const future=structuredClone(portugalCloseout);
  future.clubs.find(r=>r.clubId==='POR-avs').publicValues[0].asOf='2026-12-14';
  assert.throws(()=>append(future,prior),/invalid public value/);
  const wrongLoan=structuredClone(portugalCloseout);
  wrongLoan.loanMoves[0].player='Matheus Franca';
  assert.throws(()=>append(wrongLoan,prior),/Unsupported loan evidence/);
});

test('Portugal closeout applies loans and exact legacy corrections only to new careers',()=>{
  const W=require('../src/manager-life');
  const profile={name:'Ama Mensah',age:30,gender:'Female',nation:'Portugal',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'};
  const old=W.create(profile,'before-portugal-closeout');old.rosterEdition=portugal.edition;
  const saved=W.takeover(old,'Crystal Palace');
  const priorId='m1:ENG-crystal-palace:verified:matheus-franca';
  assert.ok(saved.roster.includes(priorId));
  const fresh=W.create(profile,'after-portugal-closeout');
  const current=W.takeover(fresh,'AVS');
  assert.equal(current.rosterEdition,catalogue.latest);
  const named=n=>W.pool.filter(p=>p.name===n);
  assert.ok(!W.pool.some(p=>p.id===priorId||p.id==='m1:TUR-samsunspor:5'||p.id==='m1:BRA-vit-ria:1'));
  assert.deepEqual(named('Matheus França').map(p=>p.club),['Alverca']);
  assert.deepEqual(named('Leo Shahar').map(p=>p.club),['Arouca']);
  assert.deepEqual(named('Pedro Santos').filter(p=>['Arouca','Famalicão'].includes(p.club)).map(p=>[p.club,p.age]).sort(),[['Arouca',26],['Famalicão',23]]);
  assert.deepEqual(named('Mohamed Kaba').filter(p=>['Gil Vicente','Lecce'].includes(p.club)).map(p=>p.club).sort(),['Gil Vicente','Lecce']);
  assert.equal(named('Rodrigo Pinho').find(p=>p.club==='AVS').marketReference.eur,150_000);
  assert.equal(named('Dani Rebollo').find(p=>p.club==='AVS').marketReference,null);
  W.activate(JSON.parse(JSON.stringify(saved)));
  assert.ok(W.pool.some(p=>p.id===priorId&&p.club==='Crystal Palace'));
  assert.equal(V.squadReview(saved,'AVS'),null);
});
