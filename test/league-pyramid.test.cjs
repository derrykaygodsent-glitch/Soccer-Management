const test=require('node:test'),a=require('node:assert/strict'),W=require('../src/manager-life'),F=require('../src/fa-season'),Y=require('../src/season-turnover');
test('the real league is a balanced double round-robin that survives the season boundary',()=>{
  let s=W.create({name:'Nia',age:34,gender:'Female',nation:'England',job:'Unemployed',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'},'ladder');
  W.activate(s);s.day=Y.dayOf(2027,6,1)-1;s=W.act(s,'advance');
  const n='England',field=F.clubs(s,n,2027),fixtures=F.fixtures(s,n,2027);
  a.equal(field.length,20,'England fields twenty clubs');
  a.equal(fixtures.length,field.length*(field.length-1),'every club meets every other home and away');
  for(const club of field){
    a.equal(fixtures.filter(f=>f.team===club).length,field.length-1,`${club} plays every rival away once`);
    a.equal(fixtures.filter(f=>f.host===club).length,field.length-1,`${club} hosts every rival once`);
  }
  for(const f of fixtures) a.ok(field.includes(f.team)&&field.includes(f.host),'the draw stays inside the division');
  a.equal(new Set(fixtures.map(f=>f.team+'|'+f.host)).size,fixtures.length,'no fixture is drawn twice');
  /* a season turnover writes the archive and keeps the same twenty clubs */
  s.day=Y.dayOf(2028,6,1)-1;s=W.act(s,'advance');
  a.deepEqual(F.clubs(s,n,2028),field,'the league keeps its clubs');
  a.ok(s.seasonBook.at(-1).nations[n].table.length===field.length,'the archive keeps the table');
  a.equal(F.dates(s,n,2028)[1]-F.dates(s,n,2028)[0],7,'the next season is weekly too');
});
