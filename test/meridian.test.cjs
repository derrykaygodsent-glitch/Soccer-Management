const test=require('node:test'),assert=require('node:assert/strict'),a=require('../src/meridian'),W=require('../src/manager-life'),F=require('../src/fa-season');

test('the world foundation is Earth: real nations, real settlements, real derbies',()=>{
  const places=a.countries.flatMap(c=>c.places);
  const clubs=new Set(a.countries.flatMap(c=>c.members.map(m=>m.id)));
  assert.equal(a.countries.length,20,'twenty nations');
  assert.equal(new Set(a.countries.map(c=>c.code)).size,20,'each with its own code');
  assert.ok(places.length>=200,`${places.length} settlements`);
  assert.equal(new Set(places.map(p=>p.id)).size,places.length,'settlement ids are unique');
  for(const c of a.countries){
    assert.ok(c.members.length>=18&&c.members.length<=20,`${c.name} fields ${c.members.length} clubs`);
    for(const m of c.members) assert.ok(clubs.has(m.id));
    for(const p of c.places) assert.ok(p.club&&clubs.has(p.club.id),`${p.name} names its founding club`);
  }
  assert.equal(a.continents.length,5);
  for(const k of a.continents) assert.ok(a.countries.filter(c=>c.continent===k.name).length>=2,`${k.name} holds a league`);
  assert.ok(a.rivalries.length>=a.continents.length,'every continent carries a derby');
  for(const r of a.rivalries) assert.ok(r.clubs.every(id=>clubs.has(id)),`${r.name} is played by two real clubs`);
  assert.equal(a.countries.filter(c=>c.name==='England').length,1);
});

test('a division table is empty before its opener and reconciles once the league starts',()=>{
  const career=W.create({name:'Ama',age:31,gender:'Female',nation:'Ghana',job:'Unemployed',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'found'},'meridian-table');
  W.activate(career);
  const opening=F.dates(career,'Ghana',2026)[0];
  const before=W.table('Ghana',opening-1);
  assert.ok(before.length>=18,`${before.length} clubs wait for the season`);
  assert.ok(before.every(r=>r.p===0),'nobody has played before the opener');
  const after=W.table('Ghana',opening+7);
  for(const r of after){
    assert.equal(r.p,r.w+r.d+r.l,'played is wins, draws and losses');
    assert.equal(r.pts,r.w*3+r.d,'points follow the results');
    assert.equal(r.gs-r.gc,r.gd,'goal difference is goals for minus goals against');
  }
  assert.equal(after.reduce((p,r)=>p+r.gd,0),0,'every goal is somebody else’s too');
});

test('the atlas map covers all twenty nations and their grounds',()=>{
  const {regions,mapView}=require('../src/atlas-map');
  assert.equal(regions.length,20);
  for(const c of regions){
    assert.ok(c.towns.length>=5,`${c.code} draws ${c.towns.length} towns`);
    assert.equal(c.neighbours.length,2);
    for(const n of c.neighbours) assert.ok(regions.find(r=>r.code===n).neighbours.includes(c.code),'borders are mutual');
    for(const t of c.towns){
      assert.ok(Number.isFinite(t.x)&&Number.isFinite(t.y),`${t.name} sits on the sheet`);
      if(t.club) assert.equal(t.club.home,t.id);
    }
  }
  const sheet=mapView('GHA','GHA-accra');
  assert.match(sheet,/Accra, Ghana/);
  assert.match(sheet,/Hearts of Oak v Asante Kotoko/,'the national derby is named by its clubs');
  assert.doesNotMatch(sheet,/undefined/);
});

test('competition totals reconcile with simulated goals, form and player records',()=>{
  for(const day of [0,42,49]){
    const {rows,players}=W.district('England',day,true);
    assert.deepEqual(rows,W.table('England',day));
    for(const r of rows){
      assert.equal(r.p,r.w+r.d+r.l);
      assert.equal(r.pts,r.w*3+r.d);
      assert.equal(r.gs-r.gc,r.gd);
      assert.equal(r.form.length,r.p);
      assert.equal(players.filter(p=>p.club===r.name).reduce((a,p)=>a+p.goals,0),r.gs);
    }
  }
});

test('catalogue registrations and district player IDs agree with the atlas',()=>{
  const ids=new Set(W.pool.map(p=>p.id));
  assert.equal(ids.size,W.pool.length,'every player has one id');
  const perClub=new Map();
  for(const p of W.pool) if(p.club) perClub.set(p.club,(perClub.get(p.club)||0)+1);
  for(const c of a.countries){
    assert.ok(W.pool.filter(p=>p.local&&p.nation===c.name).length>=20,`${c.name} has unattached trialists`);
    for(const m of c.members) assert.ok(perClub.get(m.name)>=11,`${m.name} has a squad`);
    for(const p of W.district(c.name,7,true).players) assert.ok(ids.has(p.id));
  }
  assert.ok(W.pool.every(p=>Object.values(p.attrs).every(v=>Number.isInteger(v)&&v>=1&&v<=20)),'attributes are 1–20');
});
