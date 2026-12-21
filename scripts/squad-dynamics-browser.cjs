/* npm run build && node scripts/squad-dynamics-browser.cjs [--preview] */
'use strict';
const assert=require('node:assert/strict');
const {createServer}=require('node:http');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const W=require('../src/manager-life'), Dyn=require('../src/team-dynamics');
const demo=W.create({name:'Ama Mensah',age:30,gender:'Female',nation:'Ghana',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'found'},'dressing-room-demo');
const club='Asante Kotoko';
demo.club={name:club,owner:false,appointed:0,stadium:'Baba Yara Sports Stadium'};
W.activate(demo);
const players=W.pool.filter(p=>p.club===club);
demo.roster=players.map(p=>p.id);demo.day=7;
const [first,second,third,fourth]=players;
const tie=[first.id,second.id].sort().join('|');
demo.armband=[first.id,third.id];
demo.dressing={club,people:{
  [first.id]:{...Dyn.state(demo,first),mood:45,settled:62,reason:'Wants to feel more included in the squad.'},
  [second.id]:{...Dyn.state(demo,second),mood:56},
  [third.id]:{...Dyn.state(demo,third),fitness:72,injuredUntil:11,reason:'Carrying a knock; rest is advised.'},
  [fourth.id]:{...Dyn.state(demo,fourth),mood:72,settled:45}},
  ties:{[tie]:-3,[[first.id,third.id].sort().join('|')]:4},diary:[]};
function seed(save,page){
  if(history.state?.careerId||history.state?.careerMenu)return;
  const key='touchline.careers.v2', careers=JSON.parse(localStorage.getItem(key)||'[]');
  if(!careers.some(c=>c.id===save.id))localStorage.setItem(key,JSON.stringify([...careers,save]));
  localStorage.setItem('touchline.recent.v2',save.id);
  history.replaceState({careerId:save.id,view:{page}},'');
}
const server=createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname!=='/')return res.writeHead(404).end();
  const save=url.searchParams.has('empty')?{...demo,id:'empty-dressing-room',roster:[]}:demo;
  const page=url.searchParams.has('medical')?'medical':'dynamics';
  const injection=`<script>(${seed})(${JSON.stringify(save).replace(/</g,'\\u003c')},${JSON.stringify(page)});</script>`;
  const html=readFileSync(path.join(__dirname,'..','index.html'),'utf8').replace('<head>','<head>'+injection);
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(html);
});
async function check(browser,url,width,height){
  const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.goto(url);
    const room=page.locator('.squad-dynamics'), cover=room.locator('.dyn-dressing-cover');
    await cover.getByRole('heading',{name:'Dressing room',exact:true}).waitFor();
    const art=cover.locator('img');
    await art.evaluate(img=>img.decode());
    assert.ok(await art.evaluate(img=>img.naturalWidth>1000));
    const size=await cover.boundingBox();
    assert.ok(size.height<=160,`cover is ${size.height}px high`);
    assert.equal(await room.evaluate(el=>el.scrollWidth-el.clientWidth),0);
    assert.match(await room.evaluate(el=>getComputedStyle(el).backgroundColor),/^rgba?\([^)]*(?:,\s*1\s*)?\)$/,'the room must have an opaque background so shell navigation cannot bleed through');
    if(width>=1200){const size=await room.evaluate(el=>({width:el.getBoundingClientRect().width,maxWidth:getComputedStyle(el).maxWidth,work:el.querySelector('.sd-work').getBoundingClientRect().width}));assert.equal(size.maxWidth,'none');assert.ok(size.width>1080,`Squad Dynamics should fill desktop width, got ${size.width}px`);assert.ok(size.work>1080,`Squad Dynamics view should use desktop width, got ${size.work}px`);}
    const nav=room.getByRole('navigation',{name:'Squad Dynamics views'});
    const tab=name=>nav.getByRole('button',{name,exact:true});
    await room.getByRole('heading',{name:'At a glance'}).waitFor();
    await room.getByText('Friction',{exact:true}).waitFor();
    await room.locator('.sd-harmony-metrics').waitFor();
    assert.equal(await room.locator('details').count(),0,'Squad Dynamics should not hide content in expanders');
    if(process.env.DYNAMICS_SCREENSHOTS)await page.screenshot({path:`${process.env.DYNAMICS_SCREENSHOTS}/squad-dynamics-${width}.png`});
    await tab('Hierarchy').click();
    await room.getByRole('heading',{name:'Leadership pyramid'}).waitFor();
    const tiers=room.locator('.sd-pyramid-tier');
    assert.deepEqual(await tiers.evaluateAll(nodes=>nodes.map(node=>node.dataset.tier)),['leaders','most','influential']);
    const [lead,middle,base]=await tiers.evaluateAll(nodes=>nodes.map(node=>node.getBoundingClientRect().width));
    assert.ok(lead<middle&&middle<base,'leadership pyramid widens from leaders to influential players');
    assert.equal(await room.locator('.sd-pyramid-tier li').count(),players.length,'every player is visible in one of the three tiers');
    if(process.env.DYNAMICS_SCREENSHOTS)await page.screenshot({path:`${process.env.DYNAMICS_SCREENSHOTS}/squad-hierarchy-${width}.png`});
    await tab('Relationships').click();
    await room.getByRole('heading',{name:'Relationships',exact:true}).waitFor();
    if(process.env.DYNAMICS_SCREENSHOTS)await page.screenshot({path:`${process.env.DYNAMICS_SCREENSHOTS}/squad-relationships-${width}.png`});
    const filter=room.getByLabel('Show relationships for');
    assert.equal(await filter.inputValue(),'');
    await room.getByText('Friends',{exact:true}).waitFor();
    await filter.selectOption(fourth.id);
    await room.getByText(`No relationship event has been recorded for ${fourth.name} yet.`).waitFor();
    await filter.selectOption(first.id);
    await room.locator(`.sd-relationship-card [data-v="mediate|${first.id}|${second.id}"]`).click();
    await room.getByText('Friction',{exact:true}).waitFor({state:'hidden'});
    await tab('Overview').click();
    await room.locator('.sd-room-events').getByText(/spoke with .* about the disagreement/i).waitFor();
    const saved=await page.evaluate(id=>JSON.parse(localStorage.getItem('touchline.careers.v2')).find(c=>c.id===id),demo.id);
    assert.equal(saved.dressing.ties[tie],0);
    assert.ok(saved.dressing.relationshipLog.some(event=>event.source==='Mediation'));
    await room.locator(`.sd-issue [data-v^="welcome|${fourth.id}|"]`).click();
    await room.locator('.sd-room-events').getByText(/is helping with the move/).waitFor();
    await tab('Player concerns').click();
    await room.getByRole('heading',{name:'Player mood and settling'}).waitFor();
    await room.locator('.sd-concerns').getByText(fourth.name,{exact:true}).waitFor();
    const updated=await page.evaluate(id=>JSON.parse(localStorage.getItem('touchline.careers.v2')).find(c=>c.id===id),demo.id);
    assert.equal(updated.dressing.people[fourth.id].settled,58);
    assert.deepEqual(errors,[]);
    console.log(`${width}×${height}: overview, captaincy, relationship filtering, mediation and player concerns passed`);
  }finally{await page.close();}
}
if(process.argv.includes('--preview')){
  const port=Number(process.env.PORT||4204);
  server.listen(port,'0.0.0.0',()=>console.log(`Squad Dynamics sample career ready on port ${port}`));
}else{
  const runtime=require('./browser.cjs').ensure();
  const {chromium}=require(path.join(runtime.modules,'playwright-core'));
  server.listen(0,'127.0.0.1',async()=>{
    let browser;
    try{
      browser=await chromium.launch({executablePath:runtime.executablePath,env:{...process.env,...runtime.env}});
      const url=`http://127.0.0.1:${server.address().port}/`;
      for(const [w,h] of [[1440,900],[768,840],[390,660],[320,568]])await check(browser,url,w,h);
      for(const [query,label] of [['empty','No players under your care yet.'],['medical','Medical centre']]){
        const page=await browser.newPage({serviceWorkers:'block'});
        await page.goto(url+'?'+query);
        await page.locator('.dyn-room .org-cover,.squad-dynamics .org-cover').getByText(label,{exact:true}).waitFor();
        assert.equal(await page.locator('.dyn-dressing-cover').count(),query==='medical'?0:1);
        await page.close();
      }
    }catch(error){console.error(error);process.exitCode=1;}
    finally{await browser?.close();server.close();}
  });
}
