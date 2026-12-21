/* npm run build && node scripts/training-browser.cjs
   Add --preview for a standalone preview with a sample squad. */
'use strict';
const assert = require('node:assert/strict');
const {createServer} = require('node:http');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const W = require('../src/manager-life');
const Staff = require('../src/staff-office');
const Dyn = require('../src/team-dynamics');
const demo=W.create({name:'Ama Mensah',age:30,gender:'Female',nation:'Ghana',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'found'},'training-demo');
const club='Asante Kotoko';
demo.club={name:club,owner:false,appointed:0,stadium:'Baba Yara Sports Stadium'};
demo.tactic='4-4-2';
W.activate(demo);
const players=W.pool.filter(p=>p.club===club);
demo.roster=players.map(p=>p.id);
demo.fund=1000000;
for(const key of ['3|1','6|0','7|1'])Staff.act(demo,'staffHire',key);
demo.day=7;
demo.dressing={club,people:{[players[0].id]:{...Dyn.state(demo,players[0]),fitness:60},[players[1].id]:{...Dyn.state(demo,players[1]),injuredUntil:11}},ties:{},diary:[]};
const contractsDemo=process.argv.includes('--contracts');
const backroom=contractsDemo||process.argv.includes('--backroom');
if(backroom){
  demo.day=0;
  for(const key of ['10|1','11|0','12|0'])Staff.act(demo,'staffHire',key);
  Staff.act(demo,'staffBudget','1500');
  demo.day=7;
}
Staff.morning(demo,W.pool);
if(contractsDemo){
  // Generate a mature work record using the weekly staff engine, not sample grades.
  for(let day=14;day<=147;day+=7){
    demo.day=day;
    demo.plans=demo.plans.filter(p=>p.due>day);
    Staff.morning(demo,W.pool);
  }
  if(demo.club.staffOffice.members[7].ask)Staff.act(demo,'staffRaise','7');
  demo.day=153;
  Staff.act(demo,'staffRenewalPolicy',{owner:12,score:100,reserve:8,weeks:26});
}

function seed(save,page,staffTab){
  if(history.state?.careerId || history.state?.careerMenu)return;
  const key='touchline.careers.v2', careers=JSON.parse(localStorage.getItem(key)||'[]');
  if(!careers.some(c=>c.id===save.id))localStorage.setItem(key,JSON.stringify([...careers,save]));
  localStorage.setItem('touchline.recent.v2',save.id);
  history.replaceState({careerId:save.id,view:{page,staffTab}},'');
}
const server=createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname!=='/')return res.writeHead(404).end();
  let save=demo;
  if(url.searchParams.has('empty'))save={...demo,club:null,roster:[],staff:[]};
  else if(url.searchParams.has('manual')){
    save=JSON.parse(JSON.stringify(demo));
    save.plans=save.plans.filter(p=>p.kind!=='training');
    Staff.act(save,'staffTrainingOwner','manager');
  }
  const injection=`<script>(${seed})(${JSON.stringify(save).replace(/</g,'\\u003c')},${JSON.stringify(backroom?'staff':'training')},${JSON.stringify(contractsDemo?'contracts':'overview')});</script>`;
  const html=readFileSync(path.join(__dirname,'..','index.html'),'utf8').replace('<head>','<head>'+injection);
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(html);
});

async function check(browser,url,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<900,serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(10000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.goto(url);
    const room=page.locator('.training-room');
    await room.getByRole('heading',{name:'Training',exact:true}).waitFor();
    await room.getByRole('heading',{name:'Individual training'}).waitFor();
    const focus=room.locator('[data-training-focus]').first();
    await focus.getByLabel('Training focus').selectOption('pace');
    await focus.getByRole('button',{name:'Save focus'}).click();
    assert.equal(await page.evaluate(id=>{const save=JSON.parse(localStorage.getItem('touchline.careers.v2')).find(c=>c.id===id),player=document.querySelector('[data-training-focus] input[name=id]').value;return save.trainingFocus[player];},demo.id),'pace');
    await room.locator('[data-training-focus-owner] select').selectOption('staff');
    await room.locator('[data-training-focus-owner]').getByRole('button',{name:'Save lead'}).click();
    const shared=room.locator('[data-training-focus]').nth(1);
    await shared.getByRole('button',{name:'Take control'}).click();
    await shared.getByLabel('Training focus').selectOption('agility');
    await shared.getByRole('button',{name:'Save focus'}).click();
    assert.equal(await page.evaluate(id=>{const save=JSON.parse(localStorage.getItem('touchline.careers.v2')).find(c=>c.id===id),player=document.querySelectorAll('[data-training-focus] input[name=id]')[1].value;return save.trainingFocus[player];},demo.id),'agility');
    await shared.getByRole('button',{name:'Return to staff'}).click();
    await room.locator('[data-training-focus-owner] select').selectOption('manager');
    await room.locator('[data-training-focus-owner]').getByRole('button',{name:'Save lead'}).click();
    const coaching=room.getByRole('region',{name:'Staff activity'}), practice=room.getByRole('region',{name:'Team practice'});
    await coaching.getByText(/rehearsed 4-4-2 with 11 players/).waitFor();
    await coaching.getByText('Next assignment').waitFor();
    await practice.getByText('+7 pts',{exact:true}).waitFor();
    await practice.getByText('Booked by',{exact:true}).waitFor();
    await practice.getByText('Booked',{exact:true}).waitFor();
    assert.equal(await practice.getByRole('button',{name:'Schedule practice'}).count(),0);
    assert.deepEqual(await room.evaluate(el=>[el,...el.querySelectorAll('.tg-staff-work,.tg-practice,.tg-effect,.tg-heading,.tg-individual,.tg-player-grid,.tg-player-focus')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className)),[]);
    if(width>=1200){const size=await room.evaluate(el=>({width:el.getBoundingClientRect().width,maxWidth:getComputedStyle(el).maxWidth}));assert.equal(size.maxWidth,'none');assert.ok(size.width>1120,`Training page should use the available desktop width, got ${size.width}px`);}
    assert.equal(await room.locator('details[open]').count(),0);
    if(process.env.TRAINING_SCREENSHOTS)await page.screenshot({path:`${process.env.TRAINING_SCREENSHOTS}/training-${width}.png`});
    await room.locator('summary').filter({hasText:'Training staff reports'}).click();
    await room.locator('.tg-history[open] li').first().waitFor();
    await practice.getByRole('button',{name:'Manage responsibility'}).click();
    const office=page.locator('.backroom');
    await office.getByRole('heading',{name:'Control room'}).waitFor();
    await office.getByLabel('Planning responsibility').selectOption('manager');
    await office.locator('[data-training-owner]').getByRole('button',{name:'Save'}).click();
    await office.getByText('Manager controls scheduling',{exact:true}).waitFor();
    await page.goBack();
    await practice.getByText('Booked',{exact:true}).waitFor();
    const saved=await page.evaluate(id=>JSON.parse(localStorage.getItem('touchline.careers.v2')).find(c=>c.id===id),demo.id);
    assert.deepEqual(saved.plans.filter(p=>p.kind==='training'),demo.plans.filter(p=>p.kind==='training'));
    await practice.getByRole('button',{name:'View in Calendar'}).click();
    await page.locator('.cdesk').getByRole('heading',{name:'Calendar',exact:true}).waitFor();
    assert.deepEqual(errors,[]);
    console.log(`${width}×${height}: real coaching report, delegation, takeover without duplicate booking and Calendar link passed`);
  }finally{await page.close();}
}

async function checkBackroom(browser,url,width,height){
  const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(8000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.goto(url);
    const room=page.locator('.backroom'),tab=label=>room.getByRole('navigation',{name:'Staff views'}).getByRole('button',{name:label});
    const overflow=async()=>assert.deepEqual(await room.evaluate(el=>[el,...el.querySelectorAll('.brm-main,.brm-section,.brm-candidates')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className)),[]);
    const capture=async name=>{if(process.env.BACKROOM_SCREENSHOTS)await page.screenshot({path:`${process.env.BACKROOM_SCREENSHOTS}/backroom-${name}-${width}.png`});};
    await room.getByRole('heading',{name:'Backroom & recruitment'}).waitFor();
    await room.getByText(/player proposal to sign/).waitFor();
    await overflow();await capture('control');
    await tab('Staff & duties').click();
    await room.getByLabel('Weekly responsibility').selectOption('1');
    assert.equal(await room.getByLabel('Weekly responsibility').inputValue(),'1');
    await room.getByLabel('Monthly target').selectOption('4');
    await room.getByText('Performance record',{exact:true}).waitFor();
    await room.locator('summary').filter({hasText:'Recent assignments'}).click();
    await room.locator('.brm-recent-assignments[open] li').first().waitFor();
    await overflow();await capture('staff');
    await tab('Staff contracts').click();
    await room.getByLabel('Who can renew').selectOption('12');
    await room.getByLabel('Minimum review score').selectOption('120');
    await room.getByLabel('Cash reserve').selectOption('12');
    await room.getByLabel('Extension').selectOption('13');
    await room.getByRole('button',{name:'Save rules'}).click();
    await room.getByText('Delegated',{exact:true}).waitFor();
    await overflow();await capture('contracts');
    await tab('Hire staff').click();
    await room.getByLabel('Open position').selectOption('0');
    await room.getByRole('heading',{name:'Assistant coach'}).waitFor();
    await overflow();await capture('hire');
    await room.getByRole('button',{name:'Appoint',exact:true}).first().click();
    await room.getByRole('heading',{name:'Physio',exact:true}).waitFor();
    await tab('Player pipeline').click();
    await room.getByRole('heading',{name:'Awaiting your signature'}).waitFor();
    await room.getByRole('button',{name:'Sign off'}).waitFor();
    await overflow();await capture('pipeline');
    await tab('Work log').click();
    await room.getByText(/rehearsed 4-4-2/).waitFor();
    await overflow();
    const saved=await page.evaluate(id=>JSON.parse(localStorage.getItem('touchline.careers.v2')).find(c=>c.id===id),demo.id);
    assert.equal(saved.club.staffOffice.members[3].duty,1);
    assert.equal(saved.club.staffOffice.members[3].target,4);
    assert.ok(saved.staff.includes('Assistant coach'));
    assert.deepEqual(saved.club.staffOffice.renewalPolicy,{owner:'12',score:120,reserve:12,weeks:13});
    assert.equal(saved.club.staffOffice.approvals[0].status,'pending');
    assert.deepEqual(errors,[]);
    console.log(`${width}×${height}: Backroom views, responsibilities, hiring and pending proposal passed`);
  }finally{await page.close();}
}

async function checkContracts(browser,url,width,height){
  const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce'});
  page.setDefaultTimeout(8000);
  try{
    await page.goto(url);
    const room=page.locator('.backroom');
    await room.getByRole('heading',{name:'Staff contracts',exact:true}).waitFor();
    const coach=room.getByRole('listitem').filter({hasText:/· Head coach/});
    await coach.getByRole('button',{name:'View performance'}).click();
    await room.getByText('Performance record',{exact:true}).waitFor();
    await room.getByText(/assignments delivered · \d+% of target/).waitFor();
    await room.getByText('Earlier reviews',{exact:true}).click();
    assert.ok(await room.locator('.brm-earlier-reviews[open] li').count());
    await room.getByRole('navigation',{name:'Staff views'}).getByRole('button',{name:'Staff contracts'}).click();
    if(process.env.BACKROOM_SCREENSHOTS)await page.screenshot({path:`${process.env.BACKROOM_SCREENSHOTS}/staff-renewal-${width}.png`});
    await coach.getByRole('button',{name:'Renew 26 weeks'}).click();
    const dialog=page.getByRole('dialog',{name:'Renew staff contract'});
    await dialog.getByRole('button',{name:'Renew',exact:true}).click();
    await room.getByText(/Extended 26 weeks at/).waitFor();
    const saved=await page.evaluate(id=>JSON.parse(localStorage.getItem('touchline.careers.v2')).find(c=>c.id===id),demo.id);
    assert.equal(saved.club.staffOffice.members[3].end,demo.club.staffOffice.members[3].end+182);
    assert.equal(saved.club.staffOffice.renewalLog[0].by,'Ama Mensah');
    assert.deepEqual(await room.evaluate(el=>[el,...el.querySelectorAll('.brm-main,.brm-section')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className)),[]);
    console.log(`${width}×${height}: performance history, renewal confirmation and decision log passed`);
  }finally{await page.close();}
}

if(process.argv.includes('--preview')){
  const port=Number(process.env.PORT||4200);
  server.listen(port,'0.0.0.0',()=>console.log(`${backroom?'Backroom':'Training'} sample career ready on port ${port}`));
}else{
  const runtime=require('./browser.cjs').ensure();
  const {chromium}=require(path.join(runtime.modules,'playwright-core'));
  server.listen(0,'127.0.0.1',async()=>{
    let browser;
    try{
      browser=await chromium.launch({executablePath:runtime.executablePath,env:{...process.env,...runtime.env}});
      const url=`http://127.0.0.1:${server.address().port}/`;
      for(const [width,height] of [[1440,900],[768,840],[390,660],[320,568]])await (contractsDemo?checkContracts:backroom?checkBackroom:check)(browser,url,width,height);
      const empty=await browser.newPage({serviceWorkers:'block'});
      await empty.goto(url+'?empty');
      await empty.getByText(backroom?'Take charge of a club to appoint staff and set responsibilities.':'No training staff assigned.',{exact:true}).waitFor();
      assert.equal(await empty.getByRole('button',{name:backroom?'Appoint':'Schedule practice'}).count(),0);
      await empty.close();
      if(!backroom){
        const manual=await browser.newPage({viewport:{width:390,height:660},serviceWorkers:'block'});
        await manual.goto(url+'?manual');
        const practice=manual.getByRole('region',{name:'Team practice'});
        await practice.getByLabel('Practice date').selectOption(String(demo.day+4));
        assert.equal(await practice.locator('[data-practice-out]').textContent(),'0');
        await practice.getByRole('button',{name:'Schedule practice'}).click();
        await practice.getByText('Booked',{exact:true}).waitFor();
        const save=await manual.evaluate(id=>JSON.parse(localStorage.getItem('touchline.careers.v2')).find(c=>c.id===id),demo.id);
        assert.deepEqual(save.plans.filter(p=>p.kind==='training').map(p=>p.due),[demo.day+4]);
        await manual.close();
      }
    }catch(error){console.error(error);process.exitCode=1;}
    finally{await browser?.close();server.close();}
  });
}
