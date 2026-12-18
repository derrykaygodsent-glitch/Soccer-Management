const test=require('node:test');
const a=require('node:assert/strict');
const Planner=require('../src/squad-depth');
const Dyn=require('../src/team-dynamics');
const p=(id,pos,skill=12)=>({id,name:id,pos,attrs:Object.fromEntries('handling reflexes positioning tackling composure pace workRate passing stamina shooting dribbling'.split(' ').map(k=>[k,skill]))});
const save=()=>({day:10,club:{name:'Test FC'},tactic:'4-4-2',boards:[{ids:['unchanged']}],profile:{nation:'Ghana'}});
const byRole=(data,role)=>data.groups.find(r=>r.role===role);

test('the planner counts repeated positions against the available natural pool',()=>{
  const s=save(), roster=[p('Keeper','GK'),p('CB A','DC',16),p('CB B','DC',13),p('CB C','DC',10)];
  const original=structuredClone(s), originalRoster=structuredClone(roster), data=Planner.analyse(s,roster);
  const dc=byRole(data,'DC');
  a.equal(data.formation.slots.length,11);
  a.equal(dc.need,2);
  a.deepEqual(dc.first.map(p=>p.id),['CB A','CB B']);
  a.equal(dc.backups.length,0,'the last centre-back is already needed at full-back');
  a.equal(dc.status,'thin');
  a.ok(data.groups.findIndex(r=>r.status==='gap') < data.groups.findIndex(r=>r.status==='thin'));
  a.deepEqual(s,original);
  a.deepEqual(roster,originalRoster);
});

test('injured players are visible but never counted as cover; an outfielder never replaces a goalkeeper',()=>{
  const s=save(), injured=p('Injured keeper','GK',18), roster=[injured,p('CB A','DC'),p('DM A','DM')];
  s.dressing={club:s.club.name,people:{[injured.id]:{...Dyn.state(s,injured),injuredUntil:s.day+5}}};
  const keeper=byRole(Planner.analyse(s,roster),'GK');
  a.equal(keeper.open,1);
  a.equal(keeper.first.length,0);
  a.equal(keeper.emergency.length,0);
  a.equal(keeper.out[0],injured);
});

test('emergency suggestions fill only credible positions and a player cannot fill two places',()=>{
  const s=save(), roster=[p('CB A','DC'),p('CB B','DC'),p('CB C','DC'),p('W A','W'),p('W B','W')];
  const data=Planner.analyse(s,roster), fb=byRole(data,'FB');
  a.equal(fb.emergency.length,1);
  a.equal(fb.emergency[0].id,'CB C');
  a.equal(fb.status,'gap');
  const used=data.groups.flatMap(r=>[...r.first,...r.emergency].map(p=>p.id));
  a.equal(used.length,new Set(used).size);
  a.equal(byRole(data,'ST').open,2,'wide players already needed in wide attack are not extra strikers');
});

test('full natural pools show backups but thin pools remain flagged',()=>{
  const s=save(), roster=[p('GK A','GK'),p('GK B','GK'),p('DC A','DC'),p('DC B','DC'),p('FB A','FB'),p('FB B','FB')];
  const data=Planner.analyse(s,roster);
  a.equal(byRole(data,'GK').status,'covered');
  a.equal(byRole(data,'GK').backups.length,1);
  a.equal(byRole(data,'FB').status,'thin');
});

test('the active defensive shape changes coverage demand without changing any saved picks',()=>{
  const s=save();
  s.boards[0].defenseFormation='Custom';
  s.boards[0].phaseCoordinates={defense:[{x:.04,y:.5},{x:.8,y:.5}]};
  const data=Planner.analyse(s,[]);
  a.equal(data.formation.name,'Custom');
  a.equal(data.formation.slots[1].role,'ST');
  a.equal(data.groups.reduce((n,r)=>n+r.open,0),11);
  a.deepEqual(s.boards[0].ids,['unchanged']);
});

test('the First Team panel lists problems in plain language and omits covered roles',()=>{
  const roster=[p('Solo keeper','GK'),p('CB A','DC'),p('CB B','DC'),p('CB C','DC'),p('CB D','DC'),p('FB A','FB'),p('FB B','FB')];
  const html=Planner.render(save(),roster);
  a.match(html,/Squad gaps/);
  a.match(html,/Wide players<\/b><span>2 needed, 0 available/);
  a.match(html,/No backup goalkeeper/);
  a.doesNotMatch(html,/Centre-backs|Squad Planner|Depth chart/);
  a.match(html,/data-v="scouting"/);
});

test('there is no extra panel when all roles have backup, or when there is no squad yet',()=>{
  const full=['GK','DC','FB','CM','W','ST'].flatMap(pos=>[0,1,2].map(i=>p(pos+i,pos)));
  a.equal(Planner.render(save(),full),'');
  a.equal(Planner.render(save(),[]),'');
});
