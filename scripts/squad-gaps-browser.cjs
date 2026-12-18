/* npm run build && node scripts/squad-gaps-browser.cjs
   Add --preview for a standalone preview with a sample squad. */
'use strict';
const assert = require('node:assert/strict');
const {createServer} = require('node:http');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const W = require('../src/manager-life');
const Dyn = require('../src/team-dynamics');
const demo=W.create({name:'Ama Mensah',age:30,gender:'Female',nation:'Ghana',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'found'},'squad-gaps-demo');
const club='Asante Kotoko';
demo.club={name:club,owner:false,appointed:0,stadium:'Baba Yara Sports Stadium'};
demo.tactic='4-4-2';
const players=W.pool.filter(p=>p.club===club);
demo.roster=players.map(p=>p.id);
demo.boards=[{ids:players.slice(0,11).map(p=>p.id),defenseFormation:demo.tactic}];
demo.dressing={club,people:Object.fromEntries(players.filter(p=>p.pos==='W').map(p=>[p.id,{...Dyn.state(demo,p),injuredUntil:demo.day+7}]))};

function seed(save,page){
  if(history.state?.careerId || history.state?.careerMenu)return;
  const key='touchline.careers.v2', careers=JSON.parse(localStorage.getItem(key)||'[]');
  if(!careers.some(c=>c.id===save.id))localStorage.setItem(key,JSON.stringify([...careers,save]));
  localStorage.setItem('touchline.recent.v2',save.id);
  history.replaceState({careerId:save.id,view:{page}},'');
}
const server=createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname!=='/')return res.writeHead(404).end();
  const save=url.searchParams.has('empty')?{...demo,club:null,roster:[],boards:[]}:demo;
  const injection=`<script>(${seed})(${JSON.stringify(save).replace(/</g,'\\u003c')},${JSON.stringify(url.searchParams.has('legacy')?'planner':'squad')});</script>`;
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
    const room=page.locator('#clubPage .sqd'), gaps=room.getByRole('region',{name:'Squad gaps'});
    await gaps.getByText('Wide players',{exact:true}).waitFor();
    await gaps.getByText('2 needed, 1 available',{exact:true}).waitFor();
    assert.equal(await gaps.getByText('Centre-backs',{exact:true}).count(),0,'covered positions stay out of the gaps panel');
    assert.equal(await room.locator('.sqd-pitch').count(),0);
    assert.equal(await page.getByRole('button',{name:/Squad planner/i}).count(),0);
    assert.deepEqual(await gaps.evaluate(el=>[el,...el.querySelectorAll('li')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className)),[]);
    if(process.env.SQUAD_GAP_SCREENSHOTS){
      await gaps.scrollIntoViewIfNeeded();
      await page.screenshot({path:`${process.env.SQUAD_GAP_SCREENSHOTS}/squad-gaps-${width}.png`});
    }
    await gaps.getByRole('button',{name:'Find players',exact:true}).click();
    await page.waitForFunction(()=>document.getElementById('homeScreen').dataset.mofPage==='scouting');
    const saved=await page.evaluate(id=>JSON.parse(localStorage.getItem('touchline.careers.v2')).find(c=>c.id===id).boards,demo.id);
    assert.deepEqual(saved,demo.boards);
    assert.deepEqual(errors,[]);
    console.log(`${width}×${height}: First Team gaps, scouting link and unchanged line-up passed`);
  }finally{await page.close();}
}

if(process.argv.includes('--preview')){
  const port=Number(process.env.PORT||4198);
  server.listen(port,'0.0.0.0',()=>console.log(`First Team sample career ready on port ${port}`));
}else{
  const runtime=require('./browser.cjs').ensure();
  const {chromium}=require(path.join(runtime.modules,'playwright-core'));
  server.listen(0,'127.0.0.1',async()=>{
    let browser;
    try{
      browser=await chromium.launch({executablePath:runtime.executablePath,env:{...process.env,...runtime.env}});
      const url=`http://127.0.0.1:${server.address().port}/`;
      for(const [width,height] of [[1440,900],[768,840],[390,660],[320,568]])await check(browser,url,width,height);
      const empty=await browser.newPage({serviceWorkers:'block'});
      await empty.goto(url+'?empty');
      await empty.getByText('The first shirt is still open.',{exact:true}).waitFor();
      assert.equal(await empty.getByRole('region',{name:'Squad gaps'}).count(),0);
      await empty.close();
      console.log('Empty squad shows recruitment guidance.');
      const legacy=await browser.newPage({serviceWorkers:'block'});
      await legacy.goto(url+'?legacy');
      await legacy.getByRole('region',{name:'Squad gaps'}).waitFor();
      await legacy.close();
      console.log('Old Squad Planner route opens First Team.');
    }catch(error){console.error(error);process.exitCode=1;}
    finally{await browser?.close();server.close();}
  });
}
