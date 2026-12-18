const test=require('node:test'),a=require('node:assert/strict');
const W=require('../src/manager-life'),A=require('../src/meridian'),Travel=require('../src/founder-travel'),Rules=require('../src/founding-rules'),F=require('../src/fa-season'),FA=require('../src/fa-hearing'),C=require('../src/currency'),Y=require('../src/season-turnover');
const start=(nation,id)=>W.create({name:'Ama Mensah',age:30,gender:'Female',nation,homeNation:nation,job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'found'},id);
const papers={passport:'yes',permission:'yes',address:'yes'};
test('the handbook has a documented founding route and distinct paperwork for each playable association',()=>{
 a.deepEqual(Object.keys(Rules.rules).sort(),A.countries.map(c=>c.name).sort());
 for(const c of A.countries){
  const rule=Rules.terms(c.name);a.notEqual(rule.league,c.league);a.ok(rule.fee>0&&rule.days>0&&rule.reserve>0);
  a.equal(rule.papers.length,2);a.ok(rule.sources.every(link=>link.startsWith('https://')));
 }
 a.equal(Rules.get('Ghana').league,'Regional Division Three');
 a.equal(Rules.get('England').league,'County or local grassroots league');
 a.match(Rules.get('Japan').papers[0],/KICKOFF/);
 a.equal(Rules.get('Ghana').minPlayers,18);
});
test('a founder in Ghana can fund, clear, book and complete an overseas move on the career calendar',()=>{
 let s=start('Ghana','founder-relocation');W.activate(s);
 const q=Travel.quote(s,'England');
 a.ok(q.flight>0&&q.lodging>0&&q.transfer>0&&q.hours>3);a.equal(Travel.quote(s,'Ghana'),null);
 a.throws(()=>W.act(s,'founderTravelApply',{to:'England'}),/checklist/);
 a.throws(()=>W.act({...s,cash:0},'founderTravelApply',{...papers,to:'England'}),/personal wallet/);
 s.cash=10000;const fund=s.fund=2500;
 s=W.act(s,'founderTravelApply',{...papers,to:'England'});
 a.equal(s.cash,10000-q.paperwork);a.equal(s.fund,fund);a.equal(s.profile.nation,'Ghana');
 a.throws(()=>W.act(s,'founderTravelBook'),/Wait for/);
 a.throws(()=>W.act(s,'register',{name:'Tide FC',nick:'Tide',emblem:W.emblems[0]}),/finish your move/i);
 s=JSON.parse(JSON.stringify(s));s.day=s.founderTravel.review-1;s=W.act(s,'advance');
 a.equal(s.founderTravel.status,'cleared');
 a.throws(()=>W.act({...s,cash:0},'founderTravelBook'),/cannot cover/);
 const cash=s.cash;s=W.act(s,'founderTravelBook');
 a.equal(s.cash,cash-(q.total-q.paperwork));a.equal(s.fund,fund);a.ok(s.founderTravel.land>s.founderTravel.depart);
 a.match(s.mail[0].text,/Accra.*local time.*London.*local time/);
 a.throws(()=>W.act(s,'founderTravelCancel'),/unbooked/);
 const arrival=s.plans.find(p=>p.kind==='founderArrive').due;
 while(s.day<arrival)s=W.act(s,'advance');
 a.equal(s.founderTravel.status,'arrived');a.equal(s.profile.nation,'England');a.equal(s.profile.homeNation,'Ghana');a.equal(s.profile.startCity,'London');a.equal(C.get(),'England');a.equal(s.fund,fund);
 a.equal(FA.terms(s).league,Rules.get('England').league);
});
for(const [nation,minimum,opponents,league] of [['Ghana',18,18,'Ghana Premier League'],['England',11,20,'Premier League']]){
 test(`an approved founder in ${nation} enters the top division in the last-placed club’s spot`,()=>{
  let s=start(nation,`founder-entry:${nation}`);
  const r=FA.terms(s),form={name:'Tide FC',nick:'Tide',emblem:W.emblems[0]};
  s.day=FA.foundingWindow(s).open;s.foundingPapers={nation,due:s.day};s.fund=r.minimum;
  s=W.act(s,'register',form);while(s.draft)s=W.act(s,'advance');
  a.equal(s.club.foundingRoute,nation);
  const window=F.windowInfo(s,nation),y=window.year;
  a.equal(s.club.expansionFrom,y);
  a.equal(F.clubs(s,nation,y).length,opponents,'founding approval alone does not enter the club');
  a.equal(F.major(s,nation,y),true);a.equal(F.regional(s,nation,y),false);
  s.day=nation==='Ghana'?window.lock:window.lock-1;W.activate(s);
  const all=W.pool.filter(p=>!p.club&&p.nation===nation),gk=all.find(p=>p.pos==='GK'),out=all.filter(p=>p.pos!=='GK');
  s.roster=[gk,...out.slice(0,minimum-2)].map(p=>p.id);
  let entered;
  if(s.day===window.lock){
   a.throws(()=>W.act(s,'fileEntry'),new RegExp(`${minimum} players`));
   s.roster=[gk,...out.slice(0,minimum-1)].map(p=>p.id);
   entered=W.act(s,'fileEntry');
  }else{
   entered=W.act(s,'fileEntry');a.equal(entered.entries?.[y],undefined);
   const missed=W.act(entered,'advance');
   a.equal(missed.entries?.[y],undefined);a.equal(F.clubs(missed,nation,y).length,opponents);
   entered.roster=[gk,...out.slice(0,minimum-1)].map(p=>p.id);
   entered=W.act(entered,'advance');
  }
  a.equal(entered.entries[y].name,form.name);a.equal(entered.entries[y].expansion,true);
  a.equal(F.leagueName(entered,nation,y),league);
  a.equal(F.clubs(entered,nation,y).length,opponents);
  a.ok(!F.clubs(entered,nation,y).includes(entered.entries[y].replaces));
  const games=F.fixtures(entered,nation,y).filter(f=>[f.team,f.host].includes(form.name));
  a.equal(games.length,(opponents-1)*2);
  a.ok(games.every(f=>!f.key.endsWith('|regional')));
  entered.day=games[0].day;W.activate(entered);
  const matchday=require('../src/league-matchday'),fixture=matchday.fixture(entered);
  a.equal(fixture.competition,league);
  a.equal(matchday.replay(fixture,entered).teams.length,2);
  a.ok(W.table(nation,entered.day).some(row=>row.name===form.name));
 });
}

test('each country rotates one club through a full double round robin before the July archive',()=>{
 for(const c of A.countries)for(let y=2026;y<=2031;y++){
  const s={day:Y.dayOf(y,6,1),club:{name:'Tide FC',owner:true,foundingRoute:c.name,expansionFrom:2026},entries:{[y]:{name:'Tide FC',nation:c.name,expansion:true,replaces:c.members.at(-1).name}}};
  const members=F.clubs(s,c.name,y),games=F.fixtures(s,c.name,y);
  a.deepEqual(members,[...c.members.slice(0,-1).map(m=>m.name),'Tide FC']);
  a.equal(games.length,members.length*(members.length-1));
  a.equal(new Set(games.map(g=>g.team+'|'+g.host)).size,games.length,`every pair plays both ways in ${c.name}`);
  a.ok(games.every(f=>Y.season(f.day)===y),`the ${y} season completes in ${c.name}`);
  a.equal(new Set(games.flatMap(f=>[f.day+'|'+f.team,f.day+'|'+f.host])).size,games.length*2,'no club plays twice on the same day');
 }
});

test('a saved regional entry keeps its published fixtures, then can enter the top division',()=>{
 const s=start('Ghana','legacy-regional'),y=2027,n='Ghana';
 s.day=Y.dayOf(y,8,1);
 s.club={owner:true,name:'Old Town',foundingRoute:n,regionalFrom:y};
 s.entries={[y]:{name:s.club.name,nation:n,ids:[]}};
 s.entryFiled={name:s.club.name,year:y};
 const published=F.fixtures(s,n,y);
 W.activate(s);
 a.equal(s.club.expansionFrom,y+1);
 a.equal(F.regional(s,n,y),true);
 a.deepEqual(F.fixtures(s,n,y),published);
 a.equal(F.major(s,n,y+1),true);
 a.equal(F.windowInfo(s,n).year,y+1);
 a.equal(F.clubs(s,n,y+1).includes(s.club.name),false);
});


test('an older founder blocked by a full league can now apply for the rotation place',()=>{
 const s=start('England','pre-regional-founder');
 s.club={owner:true,name:'Old Town'};s.founded=true;
 const entry=F.windowInfo(s,'England');s.day=entry.open;
 W.activate(s);
 a.equal(s.club.expansionFrom,entry.year);
 a.equal(F.canEnter(s,'England',entry.year),true);
 a.equal(F.clubs(s,'England',entry.year).length,20);
});

test('the previous bottom club sits out once, returns, and the founder is subject to the same rule',()=>{
 const n='Ghana',s=start(n,'rotation'),y=2027;
 s.club={name:'Tide FC',owner:true,foundingRoute:n,expansionFrom:y};
 const base=F.clubs(s,n,y),first=base[3],second=base[8],end=table=>table.map(name=>[name,34,0,30]);
 s.seasonBook=[{year:y-1,nations:{[n]:{table:end([...base.filter(x=>x!==first),first])}}}];
 a.equal(F.admit(s,n,y,[]).replaces,first);
 const drawn=F.fixtures(s,n,y);
 const next=F.clubs(s,n,y);
 s.seasonBook.push({year:y,nations:{[n]:{table:end([...next.filter(x=>x!==second),second])}}});
 a.equal(F.admit(s,n,y+1,[]).replaces,second);
 a.ok(F.clubs(s,n,y+1).includes(first));a.ok(!F.clubs(s,n,y+1).includes(second));
 const third=F.clubs(s,n,y+1).filter(x=>x!==s.club.name).concat(s.club.name);
 s.seasonBook.push({year:y+1,nations:{[n]:{table:end(third)}}});
 s.day=F.dates(s,n,y+2)[0];
 a.equal(F.sittingOut(s,n,y+2),true);a.equal(F.canEnter(s,n,y+2),false);a.equal(F.windowInfo(s,n).year,y+3);
 a.deepEqual(F.clubs(s,n,y+2),base);
 a.deepEqual(F.fixtures(s,n,y),drawn,'later rotation never rekeys the old draw');
});

test('a founder without a league place can arrange and play a friendly midseason',()=>{
 const n='Ghana',s=start(n,'unregistered-friendly'),y=2027;
 s.club={name:'Tide FC',owner:true,foundingRoute:n,expansionFrom:y};
 s.day=F.dates(s,n,y)[0]+90;W.activate(s);
 const pool=W.pool.filter(p=>!p.club&&p.nation===n);
 s.roster=[pool.find(p=>p.pos==='GK'),...pool.filter(p=>p.pos!=='GK').slice(0,10)].map(p=>p.id);
 a.equal(F.outsideLeague(s,n),true);
 const opponent=F.clubs(s,n,y)[0];
 let booked=W.act(s,'requestFriendly',opponent);
 booked=W.act(booked,'advance');
 a.equal(booked.friendly.host,opponent);
 booked.day=booked.friendly.day;W.activate(booked);
 const matchday=require('../src/league-matchday');
 a.equal(matchday.replay(matchday.friendly(booked),booked).teams.length,2);
 a.equal(F.clubs(booked,n,y).includes(s.club.name),false);
});

test('a founder who stays up passes the next squad check without a second application',()=>{
 const n='Ghana',s=start(n,'rotate-renewal'),y=2027;
 s.club={name:'Tide FC',owner:true,foundingRoute:n,expansionFrom:y};
 const base=F.clubs(s,n,y),first=base[1],second=base[2];
 s.entries={[y]:{name:s.club.name,nation:n,replaces:first,expansion:true,ids:[]}};
 s.seasonBook=[{year:y,nations:{[n]:{table:F.clubs(s,n,y).filter(x=>x!==second).concat(second).map(x=>[x])}}}];
 s.day=F.dates(s,n,y+1)[0]-8;W.activate(s);
 const pool=W.pool.filter(p=>!p.club&&p.nation===n);
 s.roster=[pool.find(p=>p.pos==='GK'),...pool.filter(p=>p.pos!=='GK').slice(0,17)].map(p=>p.id);
 const renewed=W.act(s,'advance');
 a.equal(renewed.entryFiled,undefined);
 a.equal(renewed.entries[y+1].replaces,second);
 a.ok(F.clubs(renewed,n,y+1).includes(first));
 a.ok(!F.clubs(renewed,n,y+1).includes(second));
});
