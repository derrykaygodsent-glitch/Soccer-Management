const test=require('node:test'), a=require('node:assert/strict'), K=require('../src/squad-registration'), W=require('../src/manager-life');
global.TLManagerLife=W;global.TLClubUI={esc:String};
function setup(){
  const s=W.create({name:'Ari',age:30,gender:'Male',nation:'Ghana',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'apply'},'registration-sheet');
  W.activate(s);s.club={name:'Asante Kotoko'};s.roster=W.pool.filter(p=>p.club===s.club.name).map(p=>p.id);s.day=0;
  return {s,pool:W.pool,c:K.contests(s,W.pool)[0]};
}
test('one selected competition opens a draft sheet with a single draft-and-shirt control per row',()=>{
  const {s,pool,c}=setup(),original=JSON.stringify(s),cup=K.contests(s,pool).find(x=>x.title==='National Cup');
  const html=K.render(s,pool,{title:cup.title});
  a.match(html,/Registration &amp; numbers/);
  a.match(html,/data-reg-title="National Cup" aria-pressed="true"/);
  a.match(html,/data-kit-box="National Cup"/);
  a.doesNotMatch(html,/data-kit-box="League"/);
  a.match(html,/data-kit-include=/);a.match(html,/data-kit-id=/);
  a.match(html,/No list filed/);a.match(html,/Review &amp; file/);
  a.equal(JSON.stringify(s),original);
  a.match(K.render(s,pool,{title:c.title}),/data-kit-box="League"/);
});
test('included player can lack a shirt; review blocks filing without changing eligibility or other drafts',()=>{
  const {s,pool,c}=setup(), initial=K.draft(s,pool,c), [id]=Object.keys(initial);
  K.file(s,pool,{title:c.title,numbers:initial});s.day++;
  const saved={...initial,[id]:null};
  K.remember(s,pool,{title:c.title,numbers:saved});
  const reload=JSON.parse(JSON.stringify(s)),draft=K.editList(reload,pool,c),report=K.review(reload,pool,c,draft);
  a.equal(draft[id],null);a.match(report.problems.join(' '),/1 missing shirt number/);
  a.deepEqual(report.removed,[]);
  a.equal(K.matchNumbers(reload,pool,K.current(reload)[0].year,c.title,reload.day)[id],initial[id]);
  a.throws(()=>K.file(reload,pool,{title:c.title,numbers:draft}),/unique/);
  const cup=K.contests(reload,pool).find(x=>x.title==='National Cup');
  a.equal(K.editList(reload,pool,cup)[id],K.draft(reload,pool,cup)[id]);
  a.match(K.render(reload,pool),/Assign 1 missing shirt number/);
});
test('locked view displays actual filed numbers and not draft additions',()=>{
  const {s,pool,c}=setup(), list=K.draft(s,pool,c), [id]=Object.keys(list);
  K.file(s,pool,{title:c.title,numbers:list});s.day++;K.remember(s,pool,{title:c.title,numbers:{...list,[id]:null}});s.day=c.first;
  const html=K.render(s,pool);
  a.match(html,/Locked/);a.match(html,/Read-only list/);a.match(html,new RegExp(`class="reg-number">#${list[id]}`));
  a.doesNotMatch(html,/data-kit-include=|data-file-kit=|Draft change/);
});
test('review distinguishes withdrawals, additions and number changes against the official list',()=>{
  const {s,pool,c}=setup(), list=K.draft(s,pool,c), [omitted,renumbered]=Object.keys(list);
  const added=omitted;delete list[omitted];
  K.file(s,pool,{title:c.title,numbers:list});s.day++;
  const modified={...list,[added]:99},withdrawn=Object.keys(list)[2];delete modified[withdrawn];modified[renumbered]=98;
  const report=K.review(s,pool,c,modified);
  a.deepEqual(report.added,[pool.find(p=>p.id===added).name]);
  a.deepEqual(report.removed,[pool.find(p=>p.id===withdrawn).name]);
  a.match(report.changed[0],/#98$/);
});
