/* npm run build && node scripts/contracts-browser.cjs */
'use strict';
const assert=require('node:assert/strict'),{createServer}=require('node:http'),{readFileSync}=require('node:fs'),path=require('node:path');
const W=require('../src/manager-life');
const demo=W.create({name:'Ama Mensah',age:30,gender:'Female',nation:'Ghana',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'contracts-workspace-demo'},'contracts-workspace-demo');
demo.club={name:'Asante Kotoko',owner:false,appointed:0};demo.day=100;W.activate(demo);
const squad=W.pool.filter(p=>p.club===demo.club.name);demo.roster=squad.map(p=>p.id);
demo.contracts=Object.fromEntries(squad.slice(0,12).map((p,i)=>[p.id,{end:demo.day+15+i*24,wage:1200+i*125,arrears:i===0?300:0}]));
function seed(career){
  if(history.state?.careerId||history.state?.careerMenu)return;
  const key='touchline.careers.v2',careers=JSON.parse(localStorage.getItem(key)||'[]');
  if(!careers.some(c=>c.id===career.id))localStorage.setItem(key,JSON.stringify([...careers,career]));
  localStorage.setItem('touchline.recent.v2',career.id);
  history.replaceState({careerId:career.id,view:{page:'contracts'}},'');
}
const server=createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');if(url.pathname!=='/')return res.writeHead(404).end();
  const html=readFileSync(path.join(__dirname,'..','index.html'),'utf8').replace('<head>',`<head><script>(${seed})(${JSON.stringify(demo).replace(/</g,'\\u003c')});</script>`);
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(html);
});
async function check(browser,url,width,height){
  const page=await browser.newPage({viewport:{width,height},serviceWorkers:'block',reducedMotion:'reduce'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
    await page.goto(url);
    const room=page.locator('.contract-room');
    await room.getByRole('heading',{name:'Contracts'}).waitFor();
    const metrics=await room.evaluate(el=>({width:el.clientWidth,scrollWidth:el.scrollWidth,agendas:[...el.querySelectorAll(':scope > .org-agenda')].map(a=>({width:a.clientWidth,scrollWidth:a.scrollWidth,maxWidth:getComputedStyle(a).maxWidth})),rows:el.querySelectorAll('tbody tr').length}));
    assert.ok(metrics.width>0&&metrics.scrollWidth<=metrics.width+1,`Contracts overflow at ${width}px: ${JSON.stringify(metrics)}`);
    assert.ok(metrics.rows>=12,`Expected expiry records at ${width}px`);
    assert.ok(metrics.agendas.length>=1&&metrics.agendas.every(a=>a.scrollWidth<=a.width+1),`Agenda overflow at ${width}px: ${JSON.stringify(metrics.agendas)}`);
    if(width>=1200){assert.ok(metrics.width>1130,`Contracts should fill desktop width, got ${metrics.width}px`);assert.ok(metrics.agendas[0].width>1100,`Expiry queue should expand on desktop, got ${metrics.agendas[0].width}px`);assert.equal(metrics.agendas[0].maxWidth,'none');}
    if(process.env.CONTRACT_SCREENSHOTS)await page.screenshot({path:path.join(process.env.CONTRACT_SCREENSHOTS,`contracts-${width}.png`)});
    const playerName=room.locator('table[data-tl-table=cards] td[data-col=name] > button').first();
    const nameFrame=await playerName.evaluate(el=>({border:getComputedStyle(el).borderTopWidth,background:getComputedStyle(el).backgroundColor}));
    assert.equal(nameFrame.border,'0px');assert.equal(nameFrame.background,'rgba(0, 0, 0, 0)');
    const freeName=room.locator('.sq-list > div > button').first();
    if(await freeName.count())assert.equal(await freeName.evaluate(el=>getComputedStyle(el).borderTopWidth),'0px');
    await playerName.click();
    await page.locator('.rec-box').getByRole('heading',{name:new RegExp(`${squad[0].name}.*contract desk`)}).waitFor();
    await page.locator('#homeNav [data-hc-open="league"]').evaluate(el=>el.click());
    const clubName=page.locator('.comp-room .comp-board th[data-col="club"] .guide-jump').first();
    await clubName.waitFor();
    const clubFrame=await clubName.evaluate(el=>({border:getComputedStyle(el).borderTopWidth,background:getComputedStyle(el).backgroundColor}));
    assert.equal(clubFrame.border,'0px');assert.equal(clubFrame.background,'rgba(0, 0, 0, 0)');
    assert.deepEqual(errors,[]);
    console.log(`${width}×${height}: contract workspace width, expiry records and player navigation passed`);
  }finally{await page.close();}
}
const runtime=require('./browser.cjs').ensure(),{chromium}=require(path.join(runtime.modules,'playwright-core'));
server.listen(0,'127.0.0.1',async()=>{let browser;try{
  browser=await chromium.launch({executablePath:runtime.executablePath,env:{...process.env,...runtime.env}});
  const url=`http://127.0.0.1:${server.address().port}/`;
  for(const [w,h] of [[1440,900],[768,840],[390,660],[320,568]])await check(browser,url,w,h);
}catch(e){console.error(e);process.exitCode=1;}finally{await browser?.close();server.close();}});
