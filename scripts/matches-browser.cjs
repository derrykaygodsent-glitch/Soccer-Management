/* npm run build && node scripts/matches-browser.cjs
   Add --preview for a standalone preview with a sample Ghana career. */
'use strict';
const assert = require('node:assert/strict');
const {createServer} = require('node:http');
const {readFileSync} = require('node:fs');
const path = require('node:path');
const W = require('../src/manager-life');
const F = require('../src/fa-season');
const demo = W.create({name:'Ama Mensah',age:30,gender:'Female',nation:'Ghana',job:'Community coach',marital:'Single',children:[],face:'Oval',skin:'Brown',path:'found'},'match-centre-demo');
const club = 'Asante Kotoko';
demo.club = {name:club,owner:false,appointed:0,stadium:'Baba Yara Sports Stadium'};
const fixtures = F.fixtures(demo,'Ghana',2026).filter(f=>[f.team,f.host].includes(club));
const next = fixtures[5];
const results = [[2,1],[1,2],[1,1],[2,0],[3,0]];
demo.day=next.day-4;
/* Activate before reading the roster: the verified squad catalogues only load on
   activate, and the seeded page re-activates this same save on boot. */
W.activate(demo);
demo.roster = W.pool.filter(p=>p.club===club).map(p=>p.id);
demo.leagueScores=Object.fromEntries(fixtures.slice(0,5).map((f,i)=>[f.key,{score:f.team===club?results[i]:[...results[i]].reverse()}]));
demo.boards=[{ids:demo.roster.slice(0,9),defenseFormation:'4-3-3'}];
demo.disciplineBans=[{club,player:demo.roster[0],fixtureKeys:[{key:next.key}]}];
demo.friendlyHistory=[{day:fixtures[0].day-5,team:'Kumasi Community XI',host:club,result:[1,2]}];

function seed(save){
  const key='touchline.careers.v2';
  if(history.state?.careerId || history.state?.careerMenu)return;
  const careers=JSON.parse(localStorage.getItem(key)||'[]');
  if(!careers.some(c=>c.id===save.id))localStorage.setItem(key,JSON.stringify([...careers,save]));
  localStorage.setItem('touchline.recent.v2',save.id);
  history.replaceState({careerId:save.id,view:{page:'fixtures'}},'');
}
const server = createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname!=='/')return res.writeHead(404).end();
  const save=url.searchParams.has('matchday')?{...demo,day:next.day}:demo;
  const injection=`<script>(${seed})(${JSON.stringify(save).replace(/</g,'\\u003c')});</script>`;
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
    const room=page.locator('.matches-desk'), nav=room.getByRole('navigation',{name:'Matches sections'});
    const fit=async()=>assert.deepEqual(await room.evaluate(el=>[el,...el.querySelectorAll('.match-hero,.match-prep,.match-season-grid,.match-record,.match-row:not([hidden])')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.className)),[]);
    await room.getByRole('heading',{name:'Match Centre'}).waitFor();
    await room.getByRole('heading',{name:/Asante Kotoko Home v Samartex Away/}).waitFor();
    const offset=await room.locator('.match-versus').evaluate(el=>{
      const badge=el.getBoundingClientRect(), circle=el.querySelector('.match-centre-circle').getBoundingClientRect();
      return {x:badge.x+badge.width/2-circle.x-circle.width/2,y:badge.y+badge.height/2-circle.y-circle.height/2};
    });
    assert.ok(Math.abs(offset.x)<0.5&&Math.abs(offset.y)<0.5,`Versus badge and centre circle are offset: ${JSON.stringify(offset)}`);
    await room.locator('.match-when').getByText(/Home/).waitFor();
    await room.getByRole('button',{name:'Prepare for match'}).waitFor();
    const prep=room.getByRole('complementary',{name:'Match preparation'});
    assert.equal(await prep.locator('.match-job-open').count(),2);
    await prep.getByRole('button',{name:/Team selection.*Needs you/}).waitFor();
    await prep.getByRole('button',{name:/Discipline.*Needs you/}).waitFor();
    assert.equal(await prep.locator('details').getAttribute('open'),null);
    await fit();
    if(process.env.MATCH_SCREENSHOTS)await page.screenshot({path:`${process.env.MATCH_SCREENSHOTS}/matches-matchday-${width}.png`});
    await prep.getByText('Other checks',{exact:false}).click();
    await prep.getByRole('button',{name:/Shape and orders/}).waitFor();
    await nav.getByRole('button',{name:'Fixtures & Results'}).click();
    await fit();
    const upcoming=room.locator('.match-upcoming'), results=room.locator('.match-results');
    assert.ok(await upcoming.locator('.match-row[hidden]').count());
    await upcoming.getByRole('button',{name:'Next',exact:true}).click();
    await upcoming.getByText(/Page 2 of/).waitFor();
    await upcoming.getByRole('button',{name:'Previous',exact:true}).click();
    await upcoming.getByText(/Page 1 of/).waitFor();
    const filter=room.getByLabel('Competition',{exact:true});
    await filter.selectOption('Friendly');
    await results.getByText('Kumasi Community XI',{exact:true}).waitFor();
    await upcoming.getByText('No upcoming fixtures for this selection.').waitFor();
    assert.equal(await results.locator('.match-row').count(),1);
    await page.goBack();
    assert.equal(await filter.inputValue(),'');
    await fit();
    if(process.env.MATCH_SCREENSHOTS)await page.screenshot({path:`${process.env.MATCH_SCREENSHOTS}/matches-results-${width}.png`});
    await nav.getByRole('button',{name:'Matchday'}).click();
    await room.getByRole('button',{name:'Prepare for match'}).click();
    await page.waitForFunction(()=>document.getElementById('homeScreen').dataset.mofPage==='tactics');
    assert.deepEqual(errors,[]);
    console.log(`${width}×${height}: Matchday, preparation, paging, filters, back navigation and tactics passed`);
  }finally{await page.close();}
}

if(process.argv.includes('--preview')){
  const port=Number(process.env.PORT||4196);
  server.listen(port,'0.0.0.0',()=>console.log(`Match Centre sample career ready on port ${port}`));
}else{
  const runtime=require('./browser.cjs').ensure();
  const {chromium}=require(path.join(runtime.modules,'playwright-core'));
  server.listen(0,'127.0.0.1',async()=>{
    let browser;
    try{
      browser=await chromium.launch({executablePath:runtime.executablePath,env:{...process.env,...runtime.env}});
      const url=`http://127.0.0.1:${server.address().port}/`;
      for(const [width,height] of [[1440,900],[768,840],[390,660],[320,568]])await check(browser,url,width,height);
      const page=await browser.newPage({serviceWorkers:'block'});
      await page.goto(url+'?matchday');
      await page.locator('.matches-desk').getByRole('button',{name:'Enter matchday',exact:true}).click({timeout:10000});
      await page.locator('#matchScreen').waitFor({state:'visible',timeout:10000});
      assert.match(await page.locator('#matchScreen').innerText(),/Samartex/i);
      await page.close();
      console.log('Enter matchday opens the advertised career fixture.');
    }catch(error){console.error(error);process.exitCode=1;}
    finally{await browser?.close();server.close();}
  });
}
