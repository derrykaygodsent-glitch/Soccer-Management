const test=require('node:test'),a=require('node:assert/strict'),K=require('../src/squad-registration'),W=require('../src/manager-life'),F=require('../src/fa-season'),Y=require('../src/season-turnover'),L=require('../src/league-matchday'),C=require('../src/cup-circuit');
function setup(){const s=W.create({name:'Ari',age:30,gender:'Male',nation:'Ghana',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'},'kit');W.activate(s);s.club={name:'Asante Kotoko'};s.roster=W.pool.filter(p=>p.club===s.club.name).map(p=>p.id);s.day=0;return s;}
test('cup and league lists are independent, with unique shirts, omission reactions, and dated revisions',()=>{let s=setup();const pool=W.pool,y=Y.season(s.day),choices=K.contests(s,pool),c=choices.find(x=>x.title==='League'),cup=choices.find(x=>x.title==='National Cup'),nums=K.draft(s,pool,c),out=s.roster.find(id=>pool.find(p=>p.id===id).pos==='ST');delete nums[out];const [first,second]=Object.keys(nums);a.throws(()=>K.file(s,pool,{title:c.title,numbers:{...nums,[first]:nums[second]}}),/unique/);K.file(s,pool,{title:c.title,numbers:nums});K.file(s,pool,{title:cup.title,numbers:K.draft(s,pool,cup)});a.equal(K.at(s,s.club.name,y,'League',0).numbers[out],undefined);a.ok(K.at(s,s.club.name,y,cup.title,0).numbers[out]);a.ok(s.dressing.people[out].mood<65||s.kitWire.length);K.explain(s,pool,'League|'+out+'|rotation');a.throws(()=>K.explain(s,pool,'League|'+out+'|rotation'));s.day=c.first;a.throws(()=>K.file(s,pool,{title:c.title,numbers:nums}),/closed/);s.day=c.reopen;K.file(s,pool,{title:c.title,numbers:{...nums,[out]:98}});a.equal(K.at(s,s.club.name,y,c.title,s.day).numbers[out],98);a.equal(K.at(s,s.club.name,y,c.title,c.first).numbers[out],undefined);});
test('managed match uses the filed squad and shirts, checkpoint and simulated starters respect omissions',()=>{let s=setup();const pool=W.pool,c=K.contests(s,pool)[0],nums=K.draft(s,pool,c),out=s.roster.find(id=>pool.find(p=>p.id===id).pos==='ST');delete nums[out];const gk=Object.keys(nums).find(id=>pool.find(p=>p.id===id).pos==='GK');nums[gk]=97;K.file(s,pool,{title:c.title,numbers:nums});const f=L.fixture(s);s.day=f.day;W.activate(s);const m=L.replay(f,s),t=m.teams[f.own];a.ok(t.players.every(p=>nums[p.id]===p.num));a.ok(!t.players.some(p=>p.id===out));a.ok(!m.substitute(f.own,t.slots.at(-1).player.id,out).ok);for(let i=0;i<60;i++)L.step(m);a.deepEqual(L.replay(JSON.parse(JSON.stringify({...f,ticks:60})),s).snapshotFrame(),m.snapshotFrame());const xi=W.district(f.n,s.day,false,f.key).starters[f.own];a.ok(xi.length===11&&!xi.includes(out));});
test('departure and return eligibility, defaults and cup list binding',()=>{const s=setup(),pool=W.pool,y=Y.season(s.day),c=K.contests(s,pool).find(x=>x.title==='National Cup'),nums=K.draft(s,pool,c);K.file(s,pool,{title:c.title,numbers:nums});const id=Object.keys(nums)[0],rec=K.at(s,s.club.name,y,c.title,0),old=s.club.name;s.moves=[{id,day:1,from:old,to:'Other'}];s.day=2;a.ok(!K.poolAt(s,pool,rec,2).some(p=>p.id===id));s.moves.push({id,day:3,from:'Other',to:old});s.day=4;a.ok(K.poolAt(s,pool,rec,4).some(p=>p.id===id));s.club={name:'Other'};a.ok(!K.draft(s,pool,c)[id]);a.equal(K.defaultLoss(s,{numbers:{[id]:1},own:0,key:'match',team:'Other',host:old}).leagueScores.match.score[1],3);});
test('advance and deadline reminders are distinct, idempotent and leave deadline day playable',()=>{const s=setup(),pool=W.pool,c=K.contests(s,pool)[0];for(const day of [c.first-4,c.first-1]){s.day=day;K.remind(s,pool);K.remind(s,pool);a.equal(s.mail.filter(m=>m.kit==='League'&&m.day===day).length,1);}a.ok(K.windowOpen(s,c));K.file(s,pool,{title:c.title,numbers:K.draft(s,pool,c)});const t=JSON.parse(JSON.stringify(s));t.day=c.close;K.remind(t,pool);a.ok(t.mail.some(m=>m.kit===c.title&&m.start===c.reopen&&m.end===t.day));});
test('unfiled shirt edits survive reloading the career without changing match numbers',()=>{const s=setup(),pool=W.pool,c=K.contests(s,pool)[0],initial=K.draft(s,pool,c),id=Object.keys(initial)[0],edited={...initial,[id]:99};K.remember(s,pool,{title:c.title,numbers:edited});const resumed=JSON.parse(JSON.stringify(s));a.deepEqual(K.editList(resumed,pool,c),edited);a.deepEqual(K.matchNumbers(resumed,pool,Y.season(s.day),c.title,s.day),initial);K.file(resumed,pool,{title:c.title,numbers:edited});a.deepEqual(resumed.kitDrafts,{});});

test('routine filings, draft omissions and routine renumbering stay out of public coverage',()=>{
 const s=setup(),pool=W.pool.map(p=>({...p,age:27})),c=K.contests(s,pool)[0],list=K.draft(s,pool,c);
 K.file(s,pool,{title:c.title,numbers:list});a.equal(s.kitWire,undefined);a.equal(s.pressConferences?.length||0,0);
 s.day++;const id=Object.keys(list)[0];s.armband=[id];const pending={...list};delete pending[id];
 K.remember(s,pool,{title:c.title,numbers:pending});a.equal(s.kitWire,undefined);a.equal(s.pressConferences?.length||0,0);
 K.file(s,pool,{title:c.title,numbers:{...list,[id]:99}});a.equal(s.kitWire,undefined);
});
test('a fit captain omitted from an official list creates one local story and a targeted press question',()=>{
 const s=setup(),pool=W.pool.map(p=>({...p,age:27})),[league,cup]=K.contests(s,pool),list=K.draft(s,pool,league);
 const captain=pool.find(p=>p.pos==='ST'&&list[p.id]);s.armband=[captain.id];
 K.file(s,pool,{title:league.title,numbers:list});s.day++;
 delete list[captain.id];K.file(s,pool,{title:league.title,numbers:list});
 const [news]=s.kitWire;a.equal(news.kind,'omission');a.equal(news.nation,'Ghana');a.equal(news.playerId,captain.id);
 const c=s.pressConferences.find(x=>x.type==='registration');a.equal(c.questions.length,1);a.equal(c.questions[0].targetPlayerId,captain.id);a.match(c.questions[0].prompt,/League list/);a.ok(s.mail.some(m=>m.pressConferenceId===c.id));
 const cupList=K.draft(s,pool,cup);delete cupList[captain.id];K.file(s,pool,{title:cup.title,numbers:cupList});a.equal(s.kitWire.length,1);
 const result=require('../src/football-press').answer(s,c.id,'explain-list');a.equal(result.complete,true);a.match(c.headline,/omission/);
});
test('a first young inclusion and a significant shirt handover are news but not press invitations',()=>{
 const s=setup(),pool=W.pool.map(p=>({...p,age:p.name==='Victor Eletu'?21:26})),c=K.contests(s,pool)[0],list=K.draft(s,pool,c);
 const young=pool.find(p=>list[p.id]&&p.name==='Victor Eletu');
 K.file(s,pool,{title:c.title,numbers:list});a.equal(s.kitWire[0].kind,'first-list');a.equal(s.kitWire[0].playerId,young.id);
 const previous=Object.keys(list).find(id=>list[id]===10), replacement=Object.keys(list).find(id=>list[id]===11);
 s.armband=[previous];s.day++;K.file(s,pool,{title:c.title,numbers:{...list,[previous]:11,[replacement]:10}});
 a.equal(s.kitWire[0].kind,'shirt');a.match(s.kitWire[0].headline,/No\. 10/);a.equal(s.pressConferences?.length||0,0);
});
test('automatic filing and injured-captain omissions do not invite the press',()=>{
 const s=setup(),pool=W.pool.map(p=>({...p,age:27})),c=K.contests(s,pool)[0],list=K.draft(s,pool,c),captain=pool.find(p=>p.pos==='ST'&&list[p.id]);
 s.armband=[captain.id];const R=require('../src/team-dynamics');s.dressing=R.room(s);s.dressing.people[captain.id]={...R.state(s,captain),injuredUntil:3};
 delete list[captain.id];K.file(s,pool,{title:c.title,numbers:list});a.equal(s.kitWire,undefined);a.equal(s.pressConferences?.length||0,0);
 const t=setup();t.day=K.contests(t,W.pool)[0].first-1;K.seal(t,W.pool);a.equal(t.kitWire,undefined);a.equal(t.pressConferences?.length||0,0);
});
